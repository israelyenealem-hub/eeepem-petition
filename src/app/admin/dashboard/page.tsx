"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PETITION_CATEGORIES } from "@/lib/constants/engineering-data";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import type { RespondentRecord } from "@/lib/exports/report-exports";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [adminName, setAdminName] = useState("Administrator");
  const [adminRole, setAdminRole] = useState("super_admin");
  const [records, setRecords] = useState<RespondentRecord[]>([]);

  useEffect(() => {
    async function loadDashboard() {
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
        .select("full_name, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!adminUser) {
        router.replace("/admin/login");
        return;
      }

      setAdminName(adminUser.full_name);
      setAdminRole(adminUser.role);

      const [{ data: profiles }, { data: submissions }] = await Promise.all([
        supabase
          .from("engineer_profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("petition_submissions").select("*"),
      ]);

      const submissionByUserId = new Map(
        (submissions ?? []).map((sub) => [sub.user_id, sub])
      );

      const mapped: RespondentRecord[] = (profiles ?? []).map((profile) => {
        const sub = submissionByUserId.get(profile.user_id);
        const codes: string[] = sub?.selected_categories ?? [];
        const titles = codes.map(
          (code) =>
            PETITION_CATEGORIES.find((c) => c.code === code)?.title ?? code
        );

        return {
          id: profile.id,
          userId: profile.user_id,
          fullName: profile.full_name,
          email: profile.email,
          degreeTitle: profile.degree_title,
          university: profile.university,
          graduationYear: profile.graduation_year,
          emailOptOut: Boolean(profile.email_opt_out),
          hasSubmittedPetition: Boolean(sub),
          selectedCategories: codes,
          selectedCategoryTitles: titles,
          otherChallengeDetails: sub?.other_challenge_details ?? null,
          submissionDate: sub?.created_at ?? null,
        };
      });

      setRecords(mapped);
      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-600">
        Loading live EEEPEM administrative dashboard...
      </div>
    );
  }

  return (
    <AdminDashboardClient
      adminName={adminName}
      adminRole={adminRole}
      records={records}
    />
  );
}
