import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { PETITION_CATEGORIES } from "@/lib/constants/engineering-data";
import { sendPetitionConfirmationEmail } from "@/lib/email/send-confirmation";

const allowedCodes = new Set(PETITION_CATEGORIES.map((c) => c.code));

const submitSchema = z.object({
  selectedCategories: z
    .array(z.string())
    .min(1, "Please select at least one professional challenge category."),
  otherChallengeDetails: z.string().max(2000).optional().default(""),
  consentConfirmed: z.literal(true, {
    message: "You must confirm the declaration before submitting.",
  }),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !user.email) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = submitSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid submission data." },
        { status: 400 }
      );
    }

    const { selectedCategories, otherChallengeDetails } = parsed.data;

    // Validate all category codes
    const invalidCode = selectedCategories.find((c) => !allowedCodes.has(c));
    if (invalidCode) {
      return NextResponse.json(
        { error: "Invalid petition category selected." },
        { status: 400 }
      );
    }

    if (
      selectedCategories.includes("other") &&
      otherChallengeDetails.trim().length < 5
    ) {
      return NextResponse.json(
        {
          error:
            "Please describe your additional professional challenge in the 'Other' text box.",
        },
        { status: 400 }
      );
    }

    // Ensure engineer profile exists
    const { data: profile, error: profileError } = await supabase
      .from("engineer_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return NextResponse.json(
        {
          error:
            "Please complete your Engineer Registration Form before submitting the petition.",
        },
        { status: 400 }
      );
    }

    // Check for duplicate submission
    const { data: existingSubmission } = await supabase
      .from("petition_submissions")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingSubmission) {
      return NextResponse.json(
        {
          error:
            "You have already submitted your petition. Duplicate submissions are not permitted.",
        },
        { status: 409 }
      );
    }

    // Insert petition submission
    const { data: inserted, error: insertError } = await supabase
      .from("petition_submissions")
      .insert({
        user_id: user.id,
        engineer_profile_id: profile.id,
        selected_categories: selectedCategories,
        other_challenge_details: selectedCategories.includes("other")
          ? otherChallengeDetails.trim()
          : null,
        consent_confirmed: true,
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      if (insertError?.code === "23505") {
        return NextResponse.json(
          {
            error:
              "You have already submitted your petition. Duplicate submissions are not permitted.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          error:
            insertError?.message ??
            "Failed to record petition in database.",
        },
        { status: 500 }
      );
    }

    // Map codes to human-readable category titles for email
    const categoryTitles = selectedCategories.map(
      (code) =>
        PETITION_CATEGORIES.find((c) => c.code === code)?.title ?? code
    );

    const emailResult = await sendPetitionConfirmationEmail({
      to: profile.email,
      fullName: profile.full_name,
      degreeTitle: profile.degree_title,
      university: profile.university,
      graduationYear: profile.graduation_year,
      categories: categoryTitles,
    });

    if (emailResult.sent) {
      await supabase
        .from("petition_submissions")
        .update({
          confirmation_email_sent: true,
          confirmation_email_sent_at: new Date().toISOString(),
        })
        .eq("id", inserted.id);
    }

    return NextResponse.json({
      success: true,
      submissionId: inserted.id,
      emailSent: emailResult.sent,
    });
  } catch (err) {
    console.error("Petition submission error:", err);
    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
