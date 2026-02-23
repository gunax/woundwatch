"use client";

import { useAssessmentList } from "@/lib/hooks/use-assessments";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

const RISK_COLORS: Record<string, string> = {
  low: "#22c55e",
  moderate: "#eab308",
  high: "#f97316",
  critical: "#ef4444",
};

export function RiskChart() {
  const { data, isLoading } = useAssessmentList({ limit: 0 });

  // We need per-level counts. Fetch small batches for each level.
  const { data: lowData } = useAssessmentList({ risk_level: "low", limit: 0 });
  const { data: modData } = useAssessmentList({ risk_level: "moderate", limit: 0 });
  const { data: highData } = useAssessmentList({ risk_level: "high", limit: 0 });
  const { data: critData } = useAssessmentList({ risk_level: "critical", limit: 0 });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="mx-auto h-48 w-48 rounded-full" />
        </CardContent>
      </Card>
    );
  }

  const chartData = [
    { name: "Low", value: lowData?.total ?? 0 },
    { name: "Moderate", value: modData?.total ?? 0 },
    { name: "High", value: highData?.total ?? 0 },
    { name: "Critical", value: critData?.total ?? 0 },
  ].filter((d) => d.value > 0);

  const colors = [
    RISK_COLORS.low,
    RISK_COLORS.moderate,
    RISK_COLORS.high,
    RISK_COLORS.critical,
  ];

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk Distribution</CardTitle>
        </CardHeader>
        <CardContent className="flex h-48 items-center justify-center">
          <p className="text-sm text-muted-foreground">No completed assessments yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Risk Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={4}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={entry.name}
                  fill={colors[["Low", "Moderate", "High", "Critical"].indexOf(entry.name)]}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
