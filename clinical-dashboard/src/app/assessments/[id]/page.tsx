"use client";

import { use } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DetailPanels } from "@/components/assessments/detail-panels";
import { useAssessment } from "@/lib/hooks/use-assessments";
import { truncateUuid } from "@/lib/utils";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function AssessmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: assessment, isLoading, error } = useAssessment(id);

  if (isLoading) {
    return (
      <DashboardShell title="Assessment" description="Loading...">
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </DashboardShell>
    );
  }

  if (error || !assessment) {
    return (
      <DashboardShell title="Assessment" description="Error loading assessment">
        <div className="flex flex-col items-center gap-4 py-12">
          <p className="text-sm text-muted-foreground">
            {error?.message ?? "Assessment not found"}
          </p>
          <Button variant="outline" asChild>
            <Link href="/assessments">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Assessments
            </Link>
          </Button>
        </div>
      </DashboardShell>
    );
  }

  const isProcessing = assessment.status === "processing";

  return (
    <DashboardShell
      title={`Assessment ${truncateUuid(assessment.assessment_id)}...`}
      description={`Patient ${truncateUuid(assessment.patient_id)}`}
      actions={
        <div className="flex items-center gap-2">
          {isProcessing && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing...
            </div>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href="/assessments">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>
        </div>
      }
    >
      <DetailPanels assessment={assessment} />
    </DashboardShell>
  );
}
