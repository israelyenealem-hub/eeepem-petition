"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Mail,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ENGINEERING_DEGREES,
  ETHIOPIAN_UNIVERSITIES,
  getGraduationYears,
} from "@/lib/constants/engineering-data";
import { SearchableSelect } from "@/components/SearchableSelect";

const OTHER_DEGREE_OPTION = "Other Engineering Fields";
const OTHER_UNIVERSITY_OPTION =
  "Other recognized Ethiopian universities and institutions";

export default function RegisterProfilePage() {
  const router = useRouter();
  const graduationYears = getGraduationYears();

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [degreeSelection, setDegreeSelection] = useState("");
  const [customDegree, setCustomDegree] = useState("");
  const [universitySelection, setUniversitySelection] = useState("");
  const [customUniversity, setCustomUniversity] = useState("");
  const [graduationYear, setGraduationYear] = useState("");

  const [initializing, setInitializing] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadUserAndProfile() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !user.email) {
        router.replace("/auth/login");
        return;
      }

      setUserId(user.id);
      setEmail(user.email);

      // Load existing profile if respondent is returning
      const { data: existing } = await supabase
        .from("engineer_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        setFullName(existing.full_name ?? "");
        if (
          ENGINEERING_DEGREES.includes(
            existing.degree_title as (typeof ENGINEERING_DEGREES)[number]
          )
        ) {
          setDegreeSelection(existing.degree_title);
        } else if (existing.degree_title) {
          setDegreeSelection(OTHER_DEGREE_OPTION);
          setCustomDegree(existing.degree_title);
        }

        if (
          ETHIOPIAN_UNIVERSITIES.includes(
            existing.university as (typeof ETHIOPIAN_UNIVERSITIES)[number]
          )
        ) {
          setUniversitySelection(existing.university);
        } else if (existing.university) {
          setUniversitySelection(OTHER_UNIVERSITY_OPTION);
          setCustomUniversity(existing.university);
        }

        setGraduationYear(existing.graduation_year ?? "");
      }

      setInitializing(false);
    }

    loadUserAndProfile();
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!userId) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    const trimmedName = fullName.trim();
    if (trimmedName.length < 3) {
      setError("Please enter your full name (at least 3 characters).");
      return;
    }

    if (!degreeSelection) {
      setError("Please select your engineering degree title.");
      return;
    }

    const finalDegree =
      degreeSelection === OTHER_DEGREE_OPTION
        ? customDegree.trim()
        : degreeSelection;

    if (!finalDegree) {
      setError("Please specify your exact engineering degree title.");
      return;
    }

    if (!universitySelection) {
      setError("Please select the university or institution you graduated from.");
      return;
    }

    const finalUniversity =
      universitySelection === OTHER_UNIVERSITY_OPTION
        ? customUniversity.trim()
        : universitySelection;

    if (!finalUniversity) {
      setError("Please specify your university or higher education institution.");
      return;
    }

    if (!graduationYear) {
      setError("Please select your year of graduation.");
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const { error: upsertError } = await supabase
      .from("engineer_profiles")
      .upsert(
        {
          user_id: userId,
          email,
          full_name: trimmedName,
          degree_title: finalDegree,
          degree_category: degreeSelection,
          university: finalUniversity,
          university_category: universitySelection,
          graduation_year: graduationYear,
        },
        { onConflict: "user_id" }
      );

    setSaving(false);

    if (upsertError) {
      setError(
        `Could not save profile: ${upsertError.message}. (Ensure database tables are configured in Stage 6.)`
      );
      return;
    }

    router.push("/petition");
    router.refresh();
  }

  if (initializing) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-slate-600">
        Loading your account details...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {/* Progress Indicator */}
      <div className="mb-6 flex items-center justify-between text-xs font-semibold text-slate-500">
        <span className="rounded-full bg-navy-900 px-3 py-1 text-white">
          Step 2 of 3: Engineer Registration
        </span>
        <span>Next: Petition Submission</span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2.5 text-navy-900">
          <GraduationCap className="h-6 w-6 text-emerald-700" />
          <div>
            <h1 className="text-xl font-bold">
              Engineer Professional Registration Form
            </h1>
            <p className="text-xs text-slate-500">
              All fields marked with * are required to verify engineering
              credentials.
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

          {/* Section A: Personal Information */}
          <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider text-navy-900">
              A. Personal Information
            </legend>

            <div>
              <label
                htmlFor="fullName"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Full Name *
              </label>
              <div className="relative mt-1.5">
                <UserCheck className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Abebe Kebede Tadesse"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="accountEmail"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Email Address (Retrieved from Account)
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="accountEmail"
                  type="email"
                  readOnly
                  value={email}
                  className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 py-2 pl-9 pr-3 text-sm text-slate-600"
                />
              </div>
            </div>
          </fieldset>

          {/* Section B: Educational and Professional Information */}
          <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider text-navy-900">
              B. Educational and Professional Information
            </legend>

            <SearchableSelect
              id="degreeTitle"
              label="Degree Title"
              placeholder="Search and select your engineering degree..."
              options={ENGINEERING_DEGREES}
              value={degreeSelection}
              onChange={(val) => {
                setDegreeSelection(val);
                if (val !== OTHER_DEGREE_OPTION) setCustomDegree("");
              }}
              required
            />

            {degreeSelection === OTHER_DEGREE_OPTION && (
              <div>
                <label
                  htmlFor="customDegree"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Specify Exact Degree Title *
                </label>
                <input
                  id="customDegree"
                  type="text"
                  required
                  value={customDegree}
                  onChange={(e) => setCustomDegree(e.target.value)}
                  placeholder="Enter your exact engineering degree title"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
                />
              </div>
            )}

            <SearchableSelect
              id="university"
              label="University Graduated From"
              placeholder="Search and select your university..."
              options={ETHIOPIAN_UNIVERSITIES}
              value={universitySelection}
              onChange={(val) => {
                setUniversitySelection(val);
                if (val !== OTHER_UNIVERSITY_OPTION) setCustomUniversity("");
              }}
              required
            />

            {universitySelection === OTHER_UNIVERSITY_OPTION && (
              <div>
                <label
                  htmlFor="customUniversity"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Specify University or Institution Name *
                </label>
                <input
                  id="customUniversity"
                  type="text"
                  required
                  value={customUniversity}
                  onChange={(e) => setCustomUniversity(e.target.value)}
                  placeholder="Enter your university or institution name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="graduationYear"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Year of Graduation *
              </label>
              <select
                id="graduationYear"
                required
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
              >
                <option value="">Select graduation year...</option>
                {graduationYears.map((yr) => (
                  <option key={yr.value} value={yr.value}>
                    {yr.label}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60"
          >
            {saving
              ? "Saving Profile..."
              : "Save & Continue to Petition Submission"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
