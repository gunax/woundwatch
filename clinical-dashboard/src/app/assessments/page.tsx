"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AssessmentFilters } from "@/components/assessments/filters";
import { DataTable } from "@/components/assessments/data-table";
import { columns } from "@/components/assessments/columns";
import { useAssessmentList } from "@/lib/hooks/use-assessments";
import type { AssessmentFilters as Filters } from "@/lib/schemas/assessment";

const PAGE_SIZE = 20;

function AssessmentListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters: Filters = {
    status: searchParams.get("status") ?? undefined,
    risk_level: searchParams.get("risk_level") ?? undefined,
    limit: PAGE_SIZE,
    offset: parseInt(searchParams.get("offset") ?? "0", 10),
  };

  const { data, isLoading, error } = useAssessmentList(filters);

  const handlePageChange = useCallback(
    (newOffset: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("offset", String(newOffset));
      router.push(`/assessments?${params.toString()}`);
    },
    [searchParams, router]
  );

  return (
    <DashboardShell
      title="Assessments"
      description="View and filter all patient SSI risk assessments"
      actions={<AssessmentFilters />}
    >
      <DataTable
        columns={columns}
        data={data?.assessments ?? []}
        total={data?.total ?? 0}
        limit={filters.limit ?? PAGE_SIZE}
        offset={filters.offset ?? 0}
        isLoading={isLoading}
        error={error as Error | null}
        onPageChange={handlePageChange}
      />
    </DashboardShell>
  );
}

export default function AssessmentsPage() {
  return (
    <Suspense>
      <AssessmentListContent />
    </Suspense>
  );
}
