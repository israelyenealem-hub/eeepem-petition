"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckSquare,
  FileSignature,
  Lock,
  Send,
  Square,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PETITION_CATEGORIES } from "@/lib/constants/engineering-data";

export default function PetitionSubmissionPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<{
    full_name: string;
    email: string;
    degree_title: string;
    university: string;
    graduation_year: string;
  } | null>(null);

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [otherDetails, setOtherDetails] = useState("");
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkEligibility() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/auth/login");
        return;
      }

      // Check if already submitted
      const { data: existingPetition } = await supabase
        .from("petition_submissions")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existingPetition) {
        router.replace("/confirmation");
        return;
      }

      // Load engineer profile
      const { data: engineerProfile } = await supabase
        .from("engineer_profiles")
        .select("full_name, email, degree_title, university, graduation_year")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!engineerProfile) {
        router.replace("/register-profile");
        return;
      }

      setProfile(engineerProfile);
      setLoading(false);
    }

    checkEligibility();
  }, [router]);

  function toggleCategory(code: string) {
    setSelectedCategories((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (selectedCategories.length === 0) {
      setError(
        "Please select at least one professional challenge category that applies to your experience."
      );
      return;
    }

    if (
      selectedCategories.includes("other") &&
      otherDetails.trim().length < 5
    ) {
      setError(
        "Please describe the additional professional challenge in the text box provided."
      );
      return;
    }

    if (!consentConfirmed) {
      setError(
        "Please check the required confirmation declaration before submitting your petition."
      );
      return;
    }

    setSubmitting(true);

    const response = await fetch("/api/petition/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        selectedCategories,
        otherChallengeDetails: otherDetails,
        consentConfirmed: true,
      }),
    });

    const result = await response.json();
    setSubmitting(false);

    if (!response.ok) {
      setError(result.error ?? "Failed to submit petition.");
      return;
    }

    router.push("/confirmation");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-600">
        Verifying your engineer profile...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Progress Indicator */}
      <div className="mb-6 flex items-center justify-between text-xs font-semibold text-slate-500">
        <span className="rounded-full bg-navy-900 px-3 py-1 text-white">
          Step 3 of 3: Petition Submission
        </span>
        <Link
          href="/register-profile"
          className="text-navy-800 hover:underline"
        >
          &larr; Edit Engineer Profile
        </Link>
      </div>

      {/* Verified Respondent Banner */}
      {profile && (
        <div className="mb-6 rounded-xl border border-navy-100 bg-navy-50 px-4 py-3.5 text-xs text-navy-900">
          <p className="font-bold">
            Submitting as: {profile.full_name} ({profile.email})
          </p>
          <p className="mt-0.5 text-slate-700">
            {profile.degree_title} &bull; {profile.university} &bull; Class of{" "}
            {profile.graduation_year}
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-start gap-3">
          <FileSignature className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Official National Petition
            </p>
            <h1 className="mt-1 text-xl font-bold leading-snug text-navy-900 sm:text-2xl">
              WHAT ARE THE MAJOR PROFESSIONAL CHALLENGES FACING ETHIOPIAN
              ENGINEERS?
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Select all challenge categories that reflect your personal or
              professional experience as an Ethiopian engineering graduate.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Selectable Petition Categories */}
          <div className="space-y-3">
            {PETITION_CATEGORIES.map((category, index) => {
              const checked = selectedCategories.includes(category.code);
              return (
                <div
                  key={category.code}
                  className={`rounded-xl border p-4 transition ${
                    checked
                      ? "border-navy-900 bg-navy-50/70"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.code)}
                    className="flex w-full items-start gap-3 text-left"
                  >
                    {checked ? (
                      <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-navy-900" />
                    ) : (
                      <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-navy-900">
                        {index + 1}. {category.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {category.description}
                      </p>
                    </div>
                  </button>

                  {category.code === "other" && checked && (
                    <div className="mt-3 pl-8">
                      <label
                        htmlFor="otherDetails"
                        className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Describe Other Professional Challenges *
                      </label>
                      <textarea
                        id="otherDetails"
                        rows={3}
                        required
                        value={otherDetails}
                        onChange={(e) => setOtherDetails(e.target.value)}
                        placeholder="Please provide clear details about the professional challenges you have experienced..."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Required Final Declaration */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-navy-900"
              />
              <span className="text-xs font-medium leading-relaxed text-slate-800 sm:text-sm">
                &ldquo;I confirm that the information I have provided is
                accurate and that I support the objectives of this
                petition.&rdquo; <span className="text-red-600">*</span>
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Submitting Petition..." : "SUBMIT PETITION"}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" />
            Protected against duplicate submissions. One verified submission per
            engineer account.
          </p>
        </form>
      </div>
    </div>
  );
}
