"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, LogOut, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PETITION_CATEGORIES } from "@/lib/constants/engineering-data";

export default function ConfirmationPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<{
    fullName: string;
    email: string;
    degreeTitle: string;
    university: string;
    graduationYear: string;
    categories: string[];
    submittedAt: string;
    emailSent: boolean;
  } | null>(null);

  useEffect(() => {
    async function loadReceipt() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/auth/login");
        return;
      }

      const [{ data: profile }, { data: submission }] = await Promise.all([
        supabase
          .from("engineer_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("petition_submissions")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      if (!profile) {
        router.replace("/register-profile");
        return;
      }

      if (!submission) {
        router.replace("/petition");
        return;
      }

      const categoryTitles = (submission.selected_categories as string[]).map(
        (code) =>
          PETITION_CATEGORIES.find((c) => c.code === code)?.title ?? code
      );

      setRecord({
        fullName: profile.full_name,
        email: profile.email,
        degreeTitle: profile.degree_title,
        university: profile.university,
        graduationYear: profile.graduation_year,
        categories: categoryTitles,
        submittedAt: new Date(submission.created_at).toLocaleString(),
        emailSent: Boolean(submission.confirmation_email_sent),
      });
      setLoading(false);
    }

    loadReceipt();
  }, [router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-slate-600">
        Loading your petition receipt...
      </div>
    );
  }

  if (!record) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="h-8 w-8 shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider">
              Petition Successfully Registered
            </p>
            <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">
              Thank You, {record.fullName}
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          Your professional information and petition have been permanently
          recorded in the{" "}
          <strong>
            Ethiopian Engineers Employment and Professional Equity Movement
          </strong>{" "}
          database.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-navy-100 bg-navy-50 px-3.5 py-2.5 text-xs text-navy-900">
          <MailCheck className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>
            {record.emailSent
              ? `A confirmation email has been sent to ${record.email}.`
              : `Confirmation receipt logged for ${record.email}.`}
          </span>
        </div>

        {/* Summary Card */}
        <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm">
          <div className="flex justify-between gap-4">
            <span className="font-semibold text-slate-500">Full Name:</span>
            <span className="font-semibold text-navy-900">
              {record.fullName}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="font-semibold text-slate-500">Degree Title:</span>
            <span className="font-semibold text-navy-900">
              {record.degreeTitle}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="font-semibold text-slate-500">University:</span>
            <span className="font-semibold text-navy-900">
              {record.university}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="font-semibold text-slate-500">
              Graduation Year:
            </span>
            <span className="font-semibold text-navy-900">
              {record.graduationYear}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="font-semibold text-slate-500">Submitted On:</span>
            <span className="text-slate-700">{record.submittedAt}</span>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="font-semibold text-slate-600">
              Selected Petition Categories:
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-navy-900">
              {record.categories.map((cat) => (
                <li key={cat}>{cat}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
          >
            Return to Home Page
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
