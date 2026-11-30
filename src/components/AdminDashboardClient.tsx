"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PETITION_CATEGORIES } from "@/lib/constants/engineering-data";
import {
  exportEmailListToCsv,
  exportExecutiveReportToPdf,
  exportRespondentsToExcel,
  type RespondentRecord,
} from "@/lib/exports/report-exports";

interface AdminDashboardClientProps {
  adminName: string;
  adminRole: string;
  records: RespondentRecord[];
}

const CHART_COLORS = [
  "#0F2744",
  "#148558",
  "#1E4E84",
  "#D97706",
  "#7C3AED",
  "#DC2626",
  "#0284C7",
  "#475569",
];

export function AdminDashboardClient({
  adminName,
  adminRole,
  records,
}: AdminDashboardClientProps) {
  const router = useRouter();

  // Table filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [degreeFilter, setDegreeFilter] = useState("");
  const [universityFilter, setUniversityFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [selectedRecord, setSelectedRecord] =
    useState<RespondentRecord | null>(null);

  // 8 Summary Metrics
  const metrics = useMemo(() => {
    const submitted = records.filter((r) => r.hasSubmittedPetition);
    const countByCode = (code: string) =>
      submitted.filter((r) => r.selectedCategories.includes(code)).length;

    return {
      totalRegistered: records.length,
      totalSubmitted: submitted.length,
      unemployed: countByCode("unemployment"),
      underpaid: countByCode("underpayment"),
      outsideCore: countByCode("outside_core_discipline"),
      exclusion: countByCode("hydraulics_exclusion"),
      lackOfDignity: countByCode("lack_of_dignity"),
      otherChallenges: countByCode("other"),
    };
  }, [records]);

  // 1. Engineering Discipline Analysis
  const disciplineStats = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      map.set(r.degreeTitle, (map.get(r.degreeTitle) ?? 0) + 1);
    });
    const total = records.length || 1;
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: Number(((count / total) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count);
  }, [records]);

  // 2. University Analysis & Ranking
  const universityStats = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      map.set(r.university, (map.get(r.university) ?? 0) + 1);
    });
    const total = records.length || 1;
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: Number(((count / total) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count);
  }, [records]);

  // 3. Graduation Year & Period Analysis
  const graduationYearStats = useMemo(() => {
    const yearMap = new Map<string, number>();
    const periods: Record<string, number> = {
      "1990–1999": 0,
      "2000–2009": 0,
      "2010–2019": 0,
      "2020–2026": 0,
      "Pending Graduates": 0,
    };

    records.forEach((r) => {
      yearMap.set(r.graduationYear, (yearMap.get(r.graduationYear) ?? 0) + 1);
      if (r.graduationYear.includes("Pending")) {
        periods["Pending Graduates"] += 1;
      } else {
        const y = parseInt(r.graduationYear, 10);
        if (y >= 1990 && y <= 1999) periods["1990–1999"] += 1;
        else if (y >= 2000 && y <= 2009) periods["2000–2009"] += 1;
        else if (y >= 2010 && y <= 2019) periods["2010–2019"] += 1;
        else if (y >= 2020) periods["2020–2026"] += 1;
      }
    });

    const byYear = Array.from(yearMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => a.year.localeCompare(b.year));

    const byPeriod = Object.entries(periods).map(([period, count]) => ({
      period,
      count,
    }));

    return { byYear, byPeriod };
  }, [records]);

  // 4. Petition Category Multi-Select Analysis
  const categoryStats = useMemo(() => {
    const submitted = records.filter((r) => r.hasSubmittedPetition);
    const totalSubmissions = submitted.length || 1;

    return PETITION_CATEGORIES.map((cat) => {
      const count = submitted.filter((r) =>
        r.selectedCategories.includes(cat.code)
      ).length;
      return {
        code: cat.code,
        shortTitle:
          cat.code === "hydraulics_exclusion"
            ? "Hydraulics & Water Exclusion"
            : cat.code === "outside_core_discipline"
            ? "Outside Core Discipline"
            : cat.code === "lack_of_dignity"
            ? "Lack of Dignity & Recognition"
            : cat.title,
        fullTitle: cat.title,
        count,
        percentage: Number(((count / totalSubmissions) * 100).toFixed(1)),
      };
    }).sort((a, b) => b.count - a.count);
  }, [records]);

  // 5. Core Employment Challenges Comparison
  const coreEmploymentComparison = useMemo(() => {
    const submitted = records.filter((r) => r.hasSubmittedPetition);
    const total = submitted.length || 1;
    const items = [
      {
        challenge: "Unemployment",
        count: metrics.unemployed,
        percentage: Number(((metrics.unemployed / total) * 100).toFixed(1)),
      },
      {
        challenge: "Underpayment",
        count: metrics.underpaid,
        percentage: Number(((metrics.underpaid / total) * 100).toFixed(1)),
      },
      {
        challenge: "Outside Core Discipline",
        count: metrics.outsideCore,
        percentage: Number(((metrics.outsideCore / total) * 100).toFixed(1)),
      },
    ];
    return items;
  }, [records, metrics]);

  // Filtered Respondent Table Rows
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (
        q &&
        !r.fullName.toLowerCase().includes(q) &&
        !r.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (degreeFilter && r.degreeTitle !== degreeFilter) return false;
      if (universityFilter && r.university !== universityFilter) return false;
      if (yearFilter && r.graduationYear !== yearFilter) return false;
      if (categoryFilter && !r.selectedCategories.includes(categoryFilter))
        return false;
      return true;
    });
  }, [
    records,
    searchQuery,
    degreeFilter,
    universityFilter,
    yearFilter,
    categoryFilter,
  ]);

  const distinctDegrees = useMemo(
    () => Array.from(new Set(records.map((r) => r.degreeTitle))).sort(),
    [records]
  );
  const distinctUniversities = useMemo(
    () => Array.from(new Set(records.map((r) => r.university))).sort(),
    [records]
  );
  const distinctYears = useMemo(
    () => Array.from(new Set(records.map((r) => r.graduationYear))).sort(),
    [records]
  );

  async function handleAdminSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Executive Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Executive Reporting &amp; Analytics Dashboard ({adminRole})
          </p>
          <h1 className="mt-1 text-xl font-bold text-navy-900 sm:text-2xl">
            EEEPEM Administrative Control Center
          </h1>
          <p className="text-xs text-slate-500">
            Signed in as {adminName} &bull; Live PostgreSQL Database Metrics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Data
          </button>

          <Link
            href="/admin/communications"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
          >
            <Mail className="h-3.5 w-3.5" />
            Email Communications
          </Link>

          <button
            type="button"
            onClick={handleAdminSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* A. Dashboard Overview: 8 Summary Cards */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-navy-900">
            A. Dashboard Overview (Real-Time Totals)
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportExecutiveReportToPdf(records)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              <FileText className="h-3.5 w-3.5" />
              Export Executive PDF Report
            </button>
            <button
              type="button"
              onClick={() => exportRespondentsToExcel(records)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              Export Full Excel (.xlsx)
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "1. Total Registered Engineers",
              value: metrics.totalRegistered,
              accent: "border-l-navy-900",
            },
            {
              label: "2. Total Submitted Petitions",
              value: metrics.totalSubmitted,
              accent: "border-l-emerald-600",
            },
            {
              label: "3. Total Unemployed Engineers",
              value: metrics.unemployed,
              accent: "border-l-amber-600",
            },
            {
              label: "4. Total Underpaid Engineers",
              value: metrics.underpaid,
              accent: "border-l-amber-600",
            },
            {
              label: "5. Outside Core Disciplines",
              value: metrics.outsideCore,
              accent: "border-l-navy-700",
            },
            {
              label: "6. Identifying Professional Exclusion",
              value: metrics.exclusion,
              accent: "border-l-red-600",
            },
            {
              label: "7. Lack of Professional Dignity",
              value: metrics.lackOfDignity,
              accent: "border-l-purple-600",
            },
            {
              label: "8. Reporting Other Challenges",
              value: metrics.otherChallenges,
              accent: "border-l-slate-600",
            },
          ].map((card) => (
            <div
              key={card.label}
              className={`rounded-xl border border-slate-200 border-l-4 ${card.accent} bg-white p-4 shadow-xs`}
            >
              <p className="text-xs font-semibold text-slate-500">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-bold text-navy-900">
                {card.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* B. Professional Statistical Reports */}
      <section className="mt-10 space-y-6">
        <h2 className="text-base font-bold text-navy-900">
          B. Professional Statistical Reports
        </h2>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* 4. Petition Category Analysis */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-navy-900">
              Petition Category Analysis (Multi-Category Selection)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Percentage of submitted petitions selecting each challenge
              category
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryStats}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="shortTitle"
                    width={150}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${value} (${item.payload.percentage}%)`,
                      "Respondents",
                    ]}
                  />
                  <Bar dataKey="count" fill="#0F2744" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Employment Challenges Comparison */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-navy-900">
              Core Employment Challenges Comparison
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Comparison of Unemployment, Underpayment, and Outside-Core
              Placement
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coreEmploymentComparison}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="challenge" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${value} (${item.payload.percentage}%)`,
                      "Engineers",
                    ]}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {coreEmploymentComparison.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 1. Engineering Discipline Analysis */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-navy-900">
              Engineering Discipline Distribution (Top Fields)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Number and percentage share of registered engineers by degree
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={disciplineStats.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={160}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${value} (${item.payload.percentage}%)`,
                      "Engineers",
                    ]}
                  />
                  <Bar dataKey="count" fill="#148558" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. University Representation & Ranking */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-navy-900">
              University Representation &amp; Ranking (Top Institutions)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Ranked by registered respondent count and percentage contribution
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={universityStats.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={160}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${value} (${item.payload.percentage}%)`,
                      "Engineers",
                    ]}
                  />
                  <Bar dataKey="count" fill="#1E4E84" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3A. Graduation Year Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-navy-900">
              Respondents by Graduation Year
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Cohort distribution across graduation years
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graduationYearStats.byYear}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F2744" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3B. Graduation Period Distribution */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-navy-900">
              Distribution by Graduation Period
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Grouped by decade and pending graduate cohorts
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={graduationYearStats.byPeriod.filter(
                      (p) => p.count > 0
                    )}
                    dataKey="count"
                    nameKey="period"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {graduationYearStats.byPeriod.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* C. Detailed Respondent Database */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-navy-900" />
            <div>
              <h2 className="text-base font-bold text-navy-900">
                C. Detailed Respondent Database ({filteredRecords.length} of{" "}
                {records.length})
              </h2>
              <p className="text-xs text-slate-500">
                Search, filter, inspect individual submissions, and export
                verified lists
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportEmailListToCsv(filteredRecords)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Email List (CSV)
            </button>
            <button
              type="button"
              onClick={() => exportRespondentsToExcel(filteredRecords)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Filtered Excel
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or email..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-navy-900 focus:outline-none"
            />
          </div>

          <select
            value={degreeFilter}
            onChange={(e) => setDegreeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-navy-900 focus:outline-none"
          >
            <option value="">All Engineering Disciplines</option>
            {distinctDegrees.map((deg) => (
              <option key={deg} value={deg}>
                {deg}
              </option>
            ))}
          </select>

          <select
            value={universityFilter}
            onChange={(e) => setUniversityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-navy-900 focus:outline-none"
          >
            <option value="">All Universities</option>
            {distinctUniversities.map((uni) => (
              <option key={uni} value={uni}>
                {uni}
              </option>
            ))}
          </select>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-navy-900 focus:outline-none"
          >
            <option value="">All Graduation Years</option>
            {distinctYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-navy-900 focus:outline-none"
          >
            <option value="">All Petition Categories</option>
            {PETITION_CATEGORIES.map((cat) => (
              <option key={cat.code} value={cat.code}>
                {cat.title}
              </option>
            ))}
          </select>
        </div>

        {/* Data Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-3 py-3">No.</th>
                <th className="px-3 py-3">Full Name</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">Degree Title</th>
                <th className="px-3 py-3">University</th>
                <th className="px-3 py-3">Graduation Year</th>
                <th className="px-3 py-3">Petition Categories</th>
                <th className="px-3 py-3">Submission Date</th>
                <th className="px-3 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No respondent records match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-medium text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-3 font-semibold text-navy-900">
                      {row.fullName}
                    </td>
                    <td className="px-3 py-3 text-slate-600">{row.email}</td>
                    <td className="px-3 py-3 text-slate-800">
                      {row.degreeTitle}
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {row.university}
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {row.graduationYear}
                    </td>
                    <td className="px-3 py-3">
                      {row.hasSubmittedPetition ? (
                        <div className="flex flex-wrap gap-1">
                          {row.selectedCategoryTitles.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-medium text-navy-900"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          Profile Only (Pending Petition)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-500">
                      {row.submissionDate
                        ? new Date(row.submissionDate).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(row)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-semibold text-navy-900 hover:bg-slate-100"
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Individual Submission Inspection Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Individual Respondent Record
                </p>
                <h3 className="mt-1 text-lg font-bold text-navy-900">
                  {selectedRecord.fullName}
                </h3>
                <p className="text-xs text-slate-500">{selectedRecord.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-4 text-xs">
              <p>
                <strong className="text-slate-600">Degree Title:</strong>{" "}
                <span className="text-navy-900">
                  {selectedRecord.degreeTitle}
                </span>
              </p>
              <p>
                <strong className="text-slate-600">University:</strong>{" "}
                <span className="text-navy-900">
                  {selectedRecord.university}
                </span>
              </p>
              <p>
                <strong className="text-slate-600">Graduation Year:</strong>{" "}
                <span className="text-navy-900">
                  {selectedRecord.graduationYear}
                </span>
              </p>
              <p>
                <strong className="text-slate-600">Submission Date:</strong>{" "}
                <span className="text-navy-900">
                  {selectedRecord.submissionDate
                    ? new Date(selectedRecord.submissionDate).toLocaleString()
                    : "Not yet submitted"}
                </span>
              </p>
            </div>

            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Selected Petition Categories
              </p>
              {selectedRecord.selectedCategoryTitles.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500">
                  No petition categories submitted yet.
                </p>
              ) : (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-navy-900">
                  {selectedRecord.selectedCategoryTitles.map((cat) => (
                    <li key={cat}>{cat}</li>
                  ))}
                </ul>
              )}

              {selectedRecord.otherChallengeDetails && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="font-bold">Other Challenge Explanation:</p>
                  <p className="mt-1 whitespace-pre-wrap">
                    {selectedRecord.otherChallengeDetails}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
