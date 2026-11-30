"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  History,
  Mail,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PETITION_CATEGORIES } from "@/lib/constants/engineering-data";

interface ProfileRow {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  degree_title: string;
  university: string;
  graduation_year: string;
  email_opt_out: boolean;
}

interface CampaignRow {
  id: string;
  template_type: string;
  subject: string;
  total_recipients: number;
  delivered_count: number;
  failed_count: number;
  status: string;
  created_at: string;
}

const TEMPLATES: Record<
  "general_announcement" | "petition_update" | "event_invitation" | "custom",
  { label: string; subject: string; body: string }
> = {
  general_announcement: {
    label: "General Movement Announcement",
    subject:
      "Update from the Ethiopian Engineers Employment and Professional Equity Movement",
    body: `Dear {{full_name}},

Thank you for standing with the Ethiopian Engineers Employment and Professional Equity Movement (EEEPEM).

We are sharing an important update regarding our ongoing advocacy for fair employment opportunities, equitable compensation, and professional recognition across engineering disciplines in Ethiopia.

Please stay tuned for upcoming milestones and collective action notices.

Best regards,
EEEPEM Organizing Team`,
  },
  petition_update: {
    label: "Petition Progress & Findings Update",
    subject: "Petition Milestone Update – Ethiopian Engineers Movement",
    body: `Dear {{full_name}},

Your voice is part of a growing national record documenting the professional challenges facing Ethiopian engineers—including unemployment, underpayment, out-of-discipline placement, and professional exclusion.

We are compiling verified insights to present clear, evidence-backed recommendations to relevant institutions and stakeholders.

Sincerely,
EEEPEM Secretariat`,
  },
  event_invitation: {
    label: "Town Hall / Consultative Session Invitation",
    subject: "Invitation: Ethiopian Engineers Consultative Forum",
    body: `Dear {{full_name}},

You are invited to participate in an upcoming consultative session organized by the Ethiopian Engineers Employment and Professional Equity Movement.

Details on the agenda, date, and participation link will follow shortly. Your perspective as an engineering graduate is vital to shaping practical solutions.

Warm regards,
EEEPEM Events & Outreach`,
  },
  custom: {
    label: "Custom Message",
    subject: "",
    body: `Dear {{full_name}},

`,
  },
};

export default function AdminCommunicationsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [submittedUserIds, setSubmittedUserIds] = useState<Set<string>>(
    new Set()
  );
  const [submissionCategoriesByUser, setSubmissionCategoriesByUser] = useState<
    Map<string, string[]>
  >(new Map());
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);

  const [degreeFilter, setDegreeFilter] = useState("");
  const [universityFilter, setUniversityFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [submittedOnly, setSubmittedOnly] = useState(false);

  const [templateType, setTemplateType] =
    useState<keyof typeof TEMPLATES>("general_announcement");
  const [subject, setSubject] = useState(
    TEMPLATES.general_announcement.subject
  );
  const [bodyText, setBodyText] = useState(TEMPLATES.general_announcement.body);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultBanner, setResultBanner] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/admin/login");
      return;
    }

    const { data: adminUser } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!adminUser) {
      router.replace("/admin/login");
      return;
    }

    const [{ data: profs }, { data: subs }, { data: campRows }] =
      await Promise.all([
        supabase.from("engineer_profiles").select("*"),
        supabase
          .from("petition_submissions")
          .select("user_id, selected_categories"),
        supabase
          .from("email_communications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(25),
      ]);

    const subMap = new Map<string, string[]>();
    for (const s of subs ?? []) {
      subMap.set(s.user_id, s.selected_categories ?? []);
    }

    setProfiles((profs ?? []) as ProfileRow[]);
    setSubmittedUserIds(new Set(subMap.keys()));
    setSubmissionCategoriesByUser(subMap);
    setCampaigns((campRows ?? []) as CampaignRow[]);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleTemplateChange(next: keyof typeof TEMPLATES) {
    setTemplateType(next);
    if (next !== "custom") {
      setSubject(TEMPLATES[next].subject);
      setBodyText(TEMPLATES[next].body);
    }
  }

  const matchingRecipients = useMemo(() => {
    return profiles.filter((p) => {
      if (degreeFilter && p.degree_title !== degreeFilter) return false;
      if (universityFilter && p.university !== universityFilter) return false;
      if (yearFilter && p.graduation_year !== yearFilter) return false;
      if (submittedOnly && !submittedUserIds.has(p.user_id)) return false;
      if (categoryFilter) {
        const cats = submissionCategoriesByUser.get(p.user_id) ?? [];
        if (!cats.includes(categoryFilter)) return false;
      }
      return true;
    });
  }, [
    profiles,
    degreeFilter,
    universityFilter,
    yearFilter,
    categoryFilter,
    submittedOnly,
    submittedUserIds,
    submissionCategoriesByUser,
  ]);

  const deliverableCount = useMemo(
    () => matchingRecipients.filter((r) => !r.email_opt_out).length,
    [matchingRecipients]
  );

  const optedOutCount = matchingRecipients.length - deliverableCount;

  const distinctDegrees = useMemo(
    () => Array.from(new Set(profiles.map((p) => p.degree_title))).sort(),
    [profiles]
  );
  const distinctUniversities = useMemo(
    () => Array.from(new Set(profiles.map((p) => p.university))).sort(),
    [profiles]
  );
  const distinctYears = useMemo(
    () => Array.from(new Set(profiles.map((p) => p.graduation_year))).sort(),
    [profiles]
  );

  async function handleSendCampaign(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResultBanner(null);

    if (deliverableCount === 0) {
      setError(
        "There are no active (non-opted-out) recipients matching your filters."
      );
      return;
    }

    setSending(true);
    const res = await fetch("/api/admin/communications/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateType,
        subject,
        bodyText,
        filters: {
          degreeTitle: degreeFilter,
          university: universityFilter,
          graduationYear: yearFilter,
          categoryCode: categoryFilter,
          submittedOnly,
        },
      }),
    });

    const data = await res.json();
    setSending(false);

    if (!res.ok) {
      setError(data.error ?? "Failed to send campaign.");
      return;
    }

    setResultBanner(
      `Campaign completed (${data.status.toUpperCase()}): ${data.deliveredCount} delivered, ${data.failedCount} failed out of ${data.totalRecipients} targeted recipients.`
    );
    await loadData();
  }

  const previewName =
    matchingRecipients.find((r) => !r.email_opt_out)?.full_name ??
    "Abebe Kebede";
  const previewBody = bodyText.replace(/\{\{\s*full_name\s*\}\}/gi, previewName);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-600">
        Loading email communications center...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
            <Mail className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900">
              Admin Email Communications
            </h1>
            <p className="text-xs text-slate-500">
              Send targeted announcements, updates, and invitations via Resend
            </p>
          </div>
        </div>

        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {resultBanner && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{resultBanner}</span>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSendCampaign}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-navy-900">
              1. Recipient Targeting
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Leave filters blank to target all registered engineers who have not
              opted out.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <select
                value={degreeFilter}
                onChange={(e) => setDegreeFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
              >
                <option value="">All Engineering Disciplines</option>
                {distinctDegrees.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={universityFilter}
                onChange={(e) => setUniversityFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
              >
                <option value="">All Universities</option>
                {distinctUniversities.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>

              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
              >
                <option value="">All Graduation Years</option>
                {distinctYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
              >
                <option value="">All Petition Categories</option>
                {PETITION_CATEGORIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={submittedOnly}
                onChange={(e) => setSubmittedOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-navy-900"
              />
              Only include engineers who have submitted a petition
            </label>

            <div className="mt-4 rounded-xl border border-navy-100 bg-navy-50 px-4 py-3 text-xs text-navy-900">
              <strong>Deliverable Recipients:</strong> {deliverableCount} active
              engineer{deliverableCount === 1 ? "" : "s"}
              {optedOutCount > 0 && (
                <span className="ml-2 text-slate-600">
                  ({optedOutCount} opted-out skipped)
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-navy-900">
              2. Message Template &amp; Content
            </h2>

            <div className="mt-3">
              <label
                htmlFor="templateSelect"
                className="block text-xs font-semibold text-slate-700"
              >
                Template Preset
              </label>
              <select
                id="templateSelect"
                value={templateType}
                onChange={(e) =>
                  handleTemplateChange(
                    e.target.value as keyof typeof TEMPLATES
                  )
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                {Object.entries(TEMPLATES).map(([key, tpl]) => (
                  <option key={key} value={key}>
                    {tpl.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label
                htmlFor="emailSubject"
                className="block text-xs font-semibold text-slate-700"
              >
                Email Subject *
              </label>
              <input
                id="emailSubject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject line"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
              />
            </div>

            <div className="mt-4">
              <label
                htmlFor="emailBody"
                className="block text-xs font-semibold text-slate-700"
              >
                Message Body * (supports{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                  {"{{full_name}}"}
                </code>
                )
              </label>
              <textarea
                id="emailBody"
                rows={8}
                required
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={sending || deliverableCount === 0}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {sending
                ? `Sending to ${deliverableCount} recipient(s)...`
                : `Send Campaign to ${deliverableCount} Recipient(s)`}
            </button>
          </div>
        </form>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-900">
              <Eye className="h-4 w-4 text-emerald-700" />
              <span>Live Recipient Preview</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Sample greeting rendered for: <strong>{previewName}</strong>
            </p>

            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <p className="font-bold text-navy-900">
                Subject: {subject || "(No subject)"}
              </p>
              <div className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-700">
                {previewBody}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-900">
              <History className="h-4 w-4 text-navy-700" />
              <span>Recent Campaigns ({campaigns.length})</span>
            </div>

            {campaigns.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No email campaigns sent yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {campaigns.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-navy-900">{c.subject}</p>
                      <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-navy-900">
                        {c.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      Delivered: <strong>{c.delivered_count}</strong> /{" "}
                      {c.total_recipients} &bull; Failed:{" "}
                      <strong>{c.failed_count}</strong> &bull;{" "}
                      {new Date(c.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
