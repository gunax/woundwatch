"use client";

import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RiskBadge } from "@/components/shared/risk-badge";
import { formatDateTime, truncateUuid } from "@/lib/utils";
import { AlertTriangle, ExternalLink } from "lucide-react";
import type { AssessmentListItem } from "@/lib/schemas/assessment";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  processing: "secondary",
  completed: "default",
  failed: "destructive",
};

export const columns: ColumnDef<AssessmentListItem>[] = [
  {
    id: "attention",
    header: "",
    cell: ({ row }) =>
      row.original.requires_immediate_attention ? (
        <AlertTriangle className="h-4 w-4 text-red-500" />
      ) : null,
    size: 40,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status] ?? "outline"}>
        {row.original.status}
      </Badge>
    ),
  },
  {
    accessorKey: "patient_id",
    header: "Patient ID",
    cell: ({ row }) => (
      <span className="font-mono text-sm">
        {truncateUuid(row.original.patient_id)}...
      </span>
    ),
  },
  {
    accessorKey: "risk_level",
    header: "Risk Level",
    cell: ({ row }) =>
      row.original.risk_level ? (
        <RiskBadge level={row.original.risk_level} />
      ) : (
        <span className="text-sm text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "submitted_at",
    header: "Submitted",
    cell: ({ row }) => (
      <span className="text-sm">
        {formatDateTime(row.original.submitted_at)}
      </span>
    ),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <Button variant="ghost" size="sm" asChild>
        <Link href={`/assessments/${row.original.assessment_id}`}>
          <ExternalLink className="mr-1 h-3 w-3" />
          View
        </Link>
      </Button>
    ),
    size: 80,
  },
];
