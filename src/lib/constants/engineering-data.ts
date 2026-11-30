export const ENGINEERING_DEGREES = [
  "Civil Engineering",
  "Hydraulics and Water Resources Engineering",
  "Water Resources and Irrigation Engineering",
  "Hydraulic Engineering",
  "Structural Engineering",
  "Geotechnical Engineering",
  "Construction Technology and Management",
  "Road and Transport Engineering",
  "Highway Engineering",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Chemical Engineering",
  "Industrial Engineering",
  "Environmental Engineering",
  "Water Supply and Environmental Engineering",
  "Computer Engineering",
  "Software Engineering",
  "Biomedical Engineering",
  "Mining Engineering",
  "Geological Engineering",
  "Petroleum Engineering",
  "Agricultural Engineering",
  "Food Engineering",
  "Materials Engineering",
  "Mechatronics Engineering",
  "Electronics and Communication Engineering",
  "Renewable Energy Engineering",
  "Other Engineering Fields",
] as const;

export const ETHIOPIAN_UNIVERSITIES = [
  "Addis Ababa University",
  "Jimma University",
  "Bahir Dar University",
  "Hawassa University",
  "Arba Minch University",
  "Mekelle University",
  "Adama Science and Technology University",
  "Haramaya University",
  "University of Gondar",
  "Debre Markos University",
  "Debre Berhan University",
  "Wolkite University",
  "Wollo University",
  "Ambo University",
  "Dire Dawa University",
  "Jigjiga University",
  "Dilla University",
  "Mizan-Tepi University",
  "Wollega University",
  "Assosa University",
  "Samara University",
  "Oda Bultum University",
  "Kotebe University of Education",
  "Addis Ababa Science and Technology University",
  "Defense University",
  "Ethiopian Institute of Architecture, Building Construction and City Development",
  "Other recognized Ethiopian universities and institutions",
] as const;

export function getGraduationYears(): { value: string; label: string }[] {
  const currentYear = 2026;
  const years: { value: string; label: string }[] = [];

  for (let y = currentYear; y >= 1990; y--) {
    years.push({ value: String(y), label: String(y) });
  }

  // Pending graduates (next 2 academic years)
  years.unshift(
    {
      value: `${currentYear + 2} (Pending)`,
      label: `${currentYear + 2} (Pending Graduate)`,
    },
    {
      value: `${currentYear + 1} (Pending)`,
      label: `${currentYear + 1} (Pending Graduate)`,
    }
  );

  return years;
}

export interface PetitionCategoryOption {
  code: string;
  title: string;
  description: string;
}

export const PETITION_CATEGORIES: PetitionCategoryOption[] = [
  {
    code: "unemployment",
    title: "Unemployment",
    description:
      "Engineering graduates unable to secure employment opportunities.",
  },
  {
    code: "underpayment",
    title: "Underpayment",
    description:
      "Engineers receiving salaries that do not reflect their qualifications, responsibilities, and professional contributions.",
  },
  {
    code: "outside_core_discipline",
    title: "Employment Outside Core Engineering Disciplines",
    description:
      "Engineers working in positions unrelated to their educational qualifications and professional specialization.",
  },
  {
    code: "hydraulics_exclusion",
    title:
      "Exclusion of Hydraulics and Water Resources Engineering Graduates from the Engineering Job Market",
    description:
      "Hydraulics and Water Resources Engineering graduates being excluded from relevant engineering vacancies, particularly when vacancies are restricted to Civil Engineering graduates despite overlapping professional competencies.",
  },
  {
    code: "lack_of_dignity",
    title: "Lack of Professional Dignity and Recognition",
    description:
      "Insufficient professional recognition, respect, career development opportunities, and institutional representation.",
  },
  {
    code: "other",
    title: "Other Professional Challenges",
    description:
      "Additional systemic, regulatory, or workplace challenges affecting Ethiopian engineers.",
  },
];
