import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-navy-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Verified National Engineering Petition
          </div>

          <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-5xl">
            Ethiopian Engineers Employment and Professional Equity Movement
          </h1>

          <p className="mt-5 max-w-3xl text-base leading-relaxed text-navy-100 sm:text-lg">
            A unified national initiative documenting unemployment,
            underpayment, employment outside core engineering disciplines,
            market exclusion, and lack of professional recognition affecting
            Ethiopian engineering graduates. Your verified voice strengthens
            evidence-based advocacy for fair recruitment and professional
            dignity.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2.5 rounded-xl bg-emerald-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Register and Submit Petition
              <ArrowRight className="h-5 w-5" />
            </Link>

            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Already Registered? Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* 4-Step Respondent Journey */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-xl font-bold text-navy-900 sm:text-2xl">
            How to Participate (Takes Under 3 Minutes)
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Every submission is linked to a verified engineer account to
            prevent duplicate entries and protect data integrity.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
              <UserPlus className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Step 1
            </p>
            <h3 className="mt-1 text-base font-bold text-navy-900">
              Create Account
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Register securely with your email address and password.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Step 2
            </p>
            <h3 className="mt-1 text-base font-bold text-navy-900">
              Engineer Details
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Provide your full name, engineering degree title, university, and
              graduation year.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
              <FileText className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Step 3
            </p>
            <h3 className="mt-1 text-base font-bold text-navy-900">
              Submit Petition
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Select the professional challenges affecting your career and
              confirm your declaration.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
              <Mail className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Step 4
            </p>
            <h3 className="mt-1 text-base font-bold text-navy-900">
              Email Confirmation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Receive immediate confirmation and updates on collective
              advocacy milestones.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
