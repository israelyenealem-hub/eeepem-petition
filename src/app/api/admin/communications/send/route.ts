import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const sendCampaignSchema = z.object({
  templateType: z.enum([
    "general_announcement",
    "petition_update",
    "event_invitation",
    "custom",
  ]),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters.").max(250),
  bodyText: z.string().trim().min(10, "Message body must be at least 10 characters.").max(10000),
  filters: z
    .object({
      degreeTitle: z.string().optional().default(""),
      university: z.string().optional().default(""),
      graduationYear: z.string().optional().default(""),
      categoryCode: z.string().optional().default(""),
      submittedOnly: z.boolean().optional().default(false),
    })
    .optional()
    .default({ degreeTitle: "", university: "", graduationYear: "", categoryCode: "", submittedOnly: false }),
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildPersonalizedHtml(params: {
  fullName: string;
  subject: string;
  bodyText: string;
}): string {
  const personalizedText = params.bodyText.replace(/\{\{\s*full_name\s*\}\}/gi, params.fullName);
  const paragraphsHtml = personalizedText
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block
        .split(/\r?\n/)
        .map((line) => escapeHtml(line))
        .join("<br />");
      return `<p style="margin: 0 0 14px;">${lines}</p>`;
    })
    .join("");

  return `
  <div style="font-family: Arial, Helvetica, sans-serif; color: #0f172a; background-color: #f8fafc; padding: 24px;">
    <div style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #0F2744; color: #ffffff; padding: 20px 24px;">
        <p style="margin: 0; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #a7f3d0; font-weight: bold;">
          EEEPEM Official Communication
        </p>
        <h1 style="margin: 6px 0 0; font-size: 17px; line-height: 1.4;">
          ${escapeHtml(params.subject)}
        </h1>
      </div>

      <div style="padding: 24px; font-size: 14px; line-height: 1.65; color: #1e293b;">
        ${paragraphsHtml}
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          Ethiopian Engineers Employment and Professional Equity Movement (EEEPEM)
        </p>
      </div>
    </div>
  </div>
  `;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { data: adminRecord } = await supabase
      .from("admin_users")
      .select("user_id, email, full_name")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!adminRecord) {
      return NextResponse.json(
        { error: "Forbidden: Administrator privileges required." },
        { status: 403 }
      );
    }

    const json = await request.json();
    const parsed = sendCampaignSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid campaign request." },
        { status: 400 }
      );
    }

    const { templateType, subject, bodyText, filters } = parsed.data;

    const [{ data: profiles }, { data: submissions }] = await Promise.all([
      supabase.from("engineer_profiles").select("*"),
      supabase.from("petition_submissions").select("*"),
    ]);

    const submissionByUser = new Map(
      (submissions ?? []).map((s) => [s.user_id, s])
    );

    const matchedProfiles = (profiles ?? []).filter((p) => {
      if (filters.degreeTitle && p.degree_title !== filters.degreeTitle) {
        return false;
      }
      if (filters.university && p.university !== filters.university) {
        return false;
      }
      if (filters.graduationYear && p.graduation_year !== filters.graduationYear) {
        return false;
      }
      const sub = submissionByUser.get(p.user_id);
      if (filters.submittedOnly && !sub) {
        return false;
      }
      if (filters.categoryCode) {
        const cats: string[] = sub?.selected_categories ?? [];
        if (!cats.includes(filters.categoryCode)) return false;
      }
      return true;
    });

    const activeRecipients = matchedProfiles.filter((p) => !p.email_opt_out);
    const optedOutCount = matchedProfiles.length - activeRecipients.length;

    if (activeRecipients.length === 0) {
      return NextResponse.json(
        {
          error:
            optedOutCount > 0
              ? `All ${optedOutCount} matching recipient(s) have opted out of email communications.`
              : "No recipients match the selected filters.",
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "EEEPEM <onboarding@resend.dev>";

    if (!apiKey || apiKey === "your_resend_api_key") {
      return NextResponse.json(
        {
          error:
            "RESEND_API_KEY is not configured in .env.local. Add a valid Resend key and restart the dev server.",
        },
        { status: 500 }
      );
    }

    const sampleHtml = buildPersonalizedHtml({
      fullName: activeRecipients[0].full_name,
      subject,
      bodyText,
    });

    const { data: campaign, error: campaignErr } = await supabase
      .from("email_communications")
      .insert({
        sent_by_admin_id: adminRecord.user_id,
        template_type: templateType,
        subject,
        body_html: sampleHtml,
        filter_criteria: filters,
        total_recipients: activeRecipients.length,
        delivered_count: 0,
        failed_count: 0,
        status: "queued",
      })
      .select("id")
      .single();

    if (campaignErr || !campaign) {
      return NextResponse.json(
        { error: campaignErr?.message ?? "Failed to create campaign record." },
        { status: 500 }
      );
    }

    const resend = new Resend(apiKey);
    let deliveredCount = 0;
    let failedCount = 0;

    for (const recipient of activeRecipients) {
      const plainText = bodyText.replace(
        /\{\{\s*full_name\s*\}\}/gi,
        recipient.full_name
      );
      const html = buildPersonalizedHtml({
        fullName: recipient.full_name,
        subject,
        bodyText,
      });

      try {
        const { data: sendData, error: sendErr } = await resend.emails.send({
          from: fromEmail,
          to: [recipient.email],
          subject,
          text: plainText,
          html,
        });

        if (sendErr) {
          failedCount += 1;
          await supabase.from("email_delivery_records").insert({
            communication_id: campaign.id,
            engineer_profile_id: recipient.id,
            recipient_email: recipient.email,
            status: "failed",
            error_message: sendErr.message,
          });
        } else {
          deliveredCount += 1;
          await supabase.from("email_delivery_records").insert({
            communication_id: campaign.id,
            engineer_profile_id: recipient.id,
            recipient_email: recipient.email,
            status: "sent",
            provider_message_id: sendData?.id ?? null,
          });
        }
      } catch (err) {
        failedCount += 1;
        await supabase.from("email_delivery_records").insert({
          communication_id: campaign.id,
          engineer_profile_id: recipient.id,
          recipient_email: recipient.email,
          status: "failed",
          error_message: err instanceof Error ? err.message : "Dispatch failed",
        });
      }
    }

    const finalStatus =
      failedCount === 0
        ? "sent"
        : deliveredCount === 0
        ? "failed"
        : "partial";

    await supabase
      .from("email_communications")
      .update({
        delivered_count: deliveredCount,
        failed_count: failedCount,
        status: finalStatus,
      })
      .eq("id", campaign.id);

    return NextResponse.json({
      success: true,
      campaignId: campaign.id,
      totalRecipients: activeRecipients.length,
      deliveredCount,
      failedCount,
      skippedOptOutCount: optedOutCount,
      status: finalStatus,
    });
  } catch (err) {
    console.error("Campaign dispatch error:", err);
    return NextResponse.json(
      { error: "Unexpected server error while sending campaign." },
      { status: 500 }
    );
  }
}

