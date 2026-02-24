"use client";

import Link from "next/link";
import { useAssessmentList } from "@/lib/hooks/use-assessments";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskBadge } from "@/components/shared/risk-badge";
import { formatRelativeTime, truncateUuid } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
};

const STATUS_COLOR: Record<string, string> = {
  processing: "text-amber-600 bg-amber-50",
  completed: "text-green-700 bg-green-50",
  failed: "text-red-600 bg-red-50",
};

export function RecentActivity() {
  const { data, isLoading } = useAssessmentList({ limit: 5 });

  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-gray-900">Recent Activity</h2>
        <Link
          href="/assessments"
          className="text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          View all
        </Link>
      </div>

      <div className="divide-y divide-gray-100">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3">
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))
        ) : (data?.assessments ?? []).length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-gray-400">
            No assessments yet
          </p>
        ) : (
          (data?.assessments ?? []).map((assessment) => (
            <Link
              key={assessment.assessment_id}
              href={`/assessments/${assessment.assessment_id}`}
              className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-gray-50"
            >
              <div className="flex items-center gap-2.5">
                {assessment.requires_immediate_attention && (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                )}
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Patient {truncateUuid(assessment.patient_id)}…
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatRelativeTime(assessment.submitted_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {assessment.risk_level && (
                  <RiskBadge level={assessment.risk_level} />
                )}
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-xs font-medium",
                    STATUS_COLOR[assessment.status] ?? "text-gray-500 bg-gray-100"
                  )}
                >
                  {STATUS_LABEL[assessment.status] ?? assessment.status}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
