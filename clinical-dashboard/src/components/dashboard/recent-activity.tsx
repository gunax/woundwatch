"use client";

import Link from "next/link";
import { useAssessmentList } from "@/lib/hooks/use-assessments";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskBadge } from "@/components/shared/risk-badge";
import { formatRelativeTime, truncateUuid } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  processing: "secondary",
  completed: "default",
  failed: "destructive",
};

export function RecentActivity() {
  const { data, isLoading } = useAssessmentList({ limit: 5 });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const assessments = data?.assessments ?? [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Activity</CardTitle>
        <Link
          href="/assessments"
          className="text-sm text-primary hover:underline"
        >
          View all
        </Link>
      </CardHeader>
      <CardContent>
        {assessments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No assessments yet</p>
        ) : (
          <div className="space-y-3">
            {assessments.map((assessment) => (
              <Link
                key={assessment.assessment_id}
                href={`/assessments/${assessment.assessment_id}`}
                className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  {assessment.requires_immediate_attention && (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  )}
                  <div>
                    <p className="text-sm font-medium">
                      Patient {truncateUuid(assessment.patient_id)}...
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatRelativeTime(assessment.submitted_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {assessment.risk_level && (
                    <RiskBadge level={assessment.risk_level} />
                  )}
                  <Badge variant={STATUS_VARIANT[assessment.status] ?? "outline"}>
                    {assessment.status}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
