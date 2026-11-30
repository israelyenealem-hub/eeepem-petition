import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import { PETITION_CATEGORIES } from "@/lib/constants/engineering-data";

export interface RespondentRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  degreeTitle: string;
  university: string;
  graduationYear: string;
  emailOptOut: boolean;
  hasSubmittedPetition: boolean;
  selectedCategories: string[];
  selectedCategoryTitles: string[];
  otherChallengeDetails: string | null;
  submissionDate: string | null;
}

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function escapeCsvField(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function computeSummaryStats(records: RespondentRecord[]) {
  const submitted = records.filter((r) => r.hasSubmittedPetition);
  const totalSubmitted = submitted.length || 1;

  const countByCode = (code: string) =>
    submitted.filter((r) => r.selectedCategories.includes(code)).length;

  const categoryBreakdown = PETITION_CATEGORIES.map((cat) => {
    const count = countByCode(cat.code);
    const pct = ((count / totalSubmitted) * 100).toFixed(1);
    return {
      code: cat.code,
      title: cat.title,
      count,
      percentageOfSubmitted: `${pct}%`,
    };
  });

  const degreeMap = new Map<string, number>();
  const uniMap = new Map<string, number>();

  for (const r of records) {
    degreeMap.set(r.degreeTitle, (degreeMap.get(r.degreeTitle) ?? 0) + 1);
    uniMap.set(r.university, (uniMap.get(r.university) ?? 0) + 1);
  }

  const totalReg = records.length || 1;

  const degrees = Array.from(degreeMap.entries())
    .map(([degree, count]) => ({
      degree,
      count,
      share: `${((count / totalReg) * 100).toFixed(1)}%`,
    }))
    .sort((a, b) => b.count - a.count);

  const universities = Array.from(uniMap.entries())
    .map(([university, count]) => ({
      university,
      count,
      share: `${((count / totalReg) * 100).toFixed(1)}%`,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalRegistered: records.length,
    totalSubmitted: submitted.length,
    unemployed: countByCode("unemployment"),
    underpaid: countByCode("underpayment"),
    outsideCore: countByCode("outside_core_discipline"),
    exclusion: countByCode("hydraulics_exclusion"),
    lackOfDignity: countByCode("lack_of_dignity"),
    otherChallenges: countByCode("other"),
    categoryBreakdown,
    degrees,
    universities,
  };
}

export function exportRespondentsToExcel(records: RespondentRecord[]) {
  const stats = computeSummaryStats(records);
  const wb = XLSX.utils.book_new();

  // Sheet 1: Overview & Category Breakdown
  const overviewRows = [
    ["EEEPEM Petition Report - Executive Summary"],
    ["Generated On", new Date().toLocaleString()],
    [],
    ["Metric", "Count"],
    ["Total Registered Engineers", stats.totalRegistered],
    ["Total Submitted Petitions", stats.totalSubmitted],
    ["Total Unemployed Engineers", stats.unemployed],
    ["Total Underpaid Engineers", stats.underpaid],
    ["Engineers Working Outside Core Disciplines", stats.outsideCore],
    ["Identifying Professional Exclusion", stats.exclusion],
    ["Reporting Lack of Professional Dignity & Recognition", stats.lackOfDignity],
    ["Reporting Other Challenges", stats.otherChallenges],
    [],
    ["Petition Challenge Category", "Count", "% of Submitted Petitions"],
    ...stats.categoryBreakdown.map((c) => [
      c.title,
      c.count,
      c.percentageOfSubmitted,
    ]),
  ];
  const wsOverview = XLSX.utils.aoa_to_sheet(overviewRows);
  XLSX.utils.book_append_sheet(wb, wsOverview, "Executive Summary");

  // Sheet 2: Disciplines & Universities
  const breakdownRows = [
    ["Engineering Discipline", "Count", "Share of Registered"],
    ...stats.degrees.map((d) => [d.degree, d.count, d.share]),
    [],
    ["University / Institution", "Count", "Share of Registered"],
    ...stats.universities.map((u) => [u.university, u.count, u.share]),
  ];
  const wsBreakdowns = XLSX.utils.aoa_to_sheet(breakdownRows);
  XLSX.utils.book_append_sheet(wb, wsBreakdowns, "Disciplines & Universities");

  // Sheet 3: Respondent Records
  const respondentRows = records.map((r, index) => ({
    No: index + 1,
    "Full Name": r.fullName,
    Email: r.email,
    "Degree Title": r.degreeTitle,
    University: r.university,
    "Graduation Year": r.graduationYear,
    "Petition Status": r.hasSubmittedPetition ? "Submitted" : "Pending",
    "Selected Petition Categories": r.selectedCategoryTitles.join("; "),
    "Other Challenge Details": r.otherChallengeDetails ?? "",
    "Submission Date": r.submissionDate
      ? new Date(r.submissionDate).toLocaleString()
      : "",
  }));
  const wsRespondents = XLSX.utils.json_to_sheet(respondentRows);
  XLSX.utils.book_append_sheet(wb, wsRespondents, "Respondents");

  XLSX.writeFile(wb, `EEEPEM_Petition_Report_${getDateStamp()}.xlsx`);
}

export function exportEmailListToCsv(records: RespondentRecord[]) {
  const headers = [
    "No",
    "Full Name",
    "Email",
    "Degree Title",
    "University",
    "Graduation Year",
    "Petition Submitted",
    "Email Opt-Out",
  ];

  const lines = [
    headers.map(escapeCsvField).join(","),
    ...records.map((r, idx) =>
      [
        idx + 1,
        r.fullName,
        r.email,
        r.degreeTitle,
        r.university,
        r.graduationYear,
        r.hasSubmittedPetition ? "Yes" : "No",
        r.emailOptOut ? "Yes" : "No",
      ]
        .map(escapeCsvField)
        .join(",")
    ),
  ];

  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `EEEPEM_Respondent_Emails_${getDateStamp()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportExecutiveReportToPdf(records: RespondentRecord[]) {
  const stats = computeSummaryStats(records);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  function ensureSpace(neededHeight: number) {
    if (y + neededHeight > pageHeight - 44) {
      doc.addPage();
      y = 48;
    }
  }

  // Header Banner
  doc.setFillColor(15, 39, 68);
  doc.rect(0, 0, pageWidth, 84, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(
    "Ethiopian Engineers Employment and Professional Equity Movement",
    margin,
    34
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Executive Petition & Workforce Analytics Report  |  Generated: ${new Date().toLocaleString()}`,
    margin,
    56
  );

  y = 108;
  doc.setTextColor(15, 23, 42);

  // Section 1: Key Summary Metrics
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Key Summary Metrics", margin, y);
  y += 18;

  const summaryItems: [string, number][] = [
    ["Total Registered Engineers", stats.totalRegistered],
    ["Total Submitted Petitions", stats.totalSubmitted],
    ["Total Unemployed Engineers", stats.unemployed],
    ["Total Underpaid Engineers", stats.underpaid],
    ["Engineers Working Outside Core Disciplines", stats.outsideCore],
    ["Identifying Professional Exclusion", stats.exclusion],
    ["Reporting Lack of Professional Dignity & Recognition", stats.lackOfDignity],
    ["Reporting Other Challenges", stats.otherChallenges],
  ];

  doc.setFontSize(10);
  for (const [label, val] of summaryItems) {
    ensureSpace(18);
    doc.setFont("helvetica", "normal");
    doc.text(`${label}:`, margin + 6, y);
    doc.setFont("helvetica", "bold");
    doc.text(String(val), pageWidth - margin - 6, y, { align: "right" });
    y += 16;
  }

  y += 10;

  // Section 2: Petition Category Breakdown
  ensureSpace(32);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("2. Petition Category Breakdown", margin, y);
  y += 18;

  doc.setFontSize(9.5);
  for (const cat of stats.categoryBreakdown) {
    const wrapped = doc.splitTextToSize(
      `• ${cat.title}: ${cat.count} (${cat.percentageOfSubmitted} of submitted)`,
      maxWidth - 8
    );
    ensureSpace(wrapped.length * 13 + 6);
    doc.setFont("helvetica", "normal");
    doc.text(wrapped, margin + 6, y);
    y += wrapped.length * 13 + 5;
  }

  y += 10;

  // Section 3: Top Engineering Disciplines
  ensureSpace(32);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("3. Top Engineering Disciplines", margin, y);
  y += 18;

  doc.setFontSize(9.5);
  for (const d of stats.degrees.slice(0, 10)) {
    const wrapped = doc.splitTextToSize(
      `• ${d.degree}: ${d.count} (${d.share})`,
      maxWidth - 8
    );
    ensureSpace(wrapped.length * 13 + 4);
    doc.setFont("helvetica", "normal");
    doc.text(wrapped, margin + 6, y);
    y += wrapped.length * 13 + 4;
  }

  y += 10;

  // Section 4: Top Universities
  ensureSpace(32);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("4. Top Universities & Institutions", margin, y);
  y += 18;

  doc.setFontSize(9.5);
  for (const u of stats.universities.slice(0, 10)) {
    const wrapped = doc.splitTextToSize(
      `• ${u.university}: ${u.count} (${u.share})`,
      maxWidth - 8
    );
    ensureSpace(wrapped.length * 13 + 4);
    doc.setFont("helvetica", "normal");
    doc.text(wrapped, margin + 6, y);
    y += wrapped.length * 13 + 4;
  }

  y += 10;

  // Section 5: Respondent Roster Snapshot
  ensureSpace(32);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(
    `5. Respondent Roster (${records.length} Record${records.length === 1 ? "" : "s"})`,
    margin,
    y
  );
  y += 18;

  doc.setFontSize(9);
  records.slice(0, 50).forEach((r, idx) => {
    const line = `${idx + 1}. ${r.fullName} (${r.email}) — ${r.degreeTitle}, ${r.university} [${r.graduationYear}]`;
    const wrapped = doc.splitTextToSize(line, maxWidth - 8);
    ensureSpace(wrapped.length * 12 + 4);
    doc.setFont("helvetica", "normal");
    doc.text(wrapped, margin + 6, y);
    y += wrapped.length * 12 + 4;
  });

  doc.save(`EEEPEM_Executive_Report_${getDateStamp()}.pdf`);
}
