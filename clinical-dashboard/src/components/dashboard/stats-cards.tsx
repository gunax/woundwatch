"use client";

import { ClipboardList, AlertTriangle, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAssessmentStats } from "@/lib/hooks/use-assessments";
import { cn } from "@/lib/utils";

const CARDS = [
  {
    title: "Total Assessments",
    key: "total" as const,
    icon: ClipboardList,
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    valueColor: "text-gray-900",
  },
  {
    title: "Critical Alerts",
    key: "critical" as const,
    icon: AlertTriangle,
    iconBg: "bg-red-50",
    iconColor: "text-red-600",
    valueColor: "text-red-700",
  },
  {
    title: "Processing",
    key: "processing" as const,
    icon: Loader2,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    valueColor: "text-gray-900",
  },
];

export function StatsCards() {
  const { data: stats, isLoading, error } = useAssessmentStats();

  if (error) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        Failed to load stats: {(error as Error).message}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-gray-200 bg-white p-5">
            <Skeleton className="mb-3 h-3 w-28" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {CARDS.map((card) => (
        <div
          key={card.title}
          className="flex items-start justify-between rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              {card.title}
            </p>
            <p className={cn("mt-1.5 text-3xl font-semibold", card.valueColor)}>
              {stats?.[card.key] ?? 0}
            </p>
          </div>
          <div className={cn("rounded-lg p-2", card.iconBg)}>
            <card.icon className={cn("h-5 w-5", card.iconColor)} />
          </div>
        </div>
      ))}
    </div>
  );
}
