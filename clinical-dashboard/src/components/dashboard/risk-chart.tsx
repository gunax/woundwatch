"use client";

import { useAssessmentList } from "@/lib/hooks/use-assessments";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

const RISK_COLORS: Record<string, string> = {
  Low: "#16a34a",
  Moderate: "#d97706",
  High: "#ea580c",
  Critical: "#dc2626",
};

export function RiskChart() {
  const { isLoading } = useAssessmentList({ limit: 0 });
  const { data: lowData } = useAssessmentList({ risk_level: "low", limit: 0 });
  const { data: modData } = useAssessmentList({ risk_level: "moderate", limit: 0 });
  const { data: highData } = useAssessmentList({ risk_level: "high", limit: 0 });
  const { data: critData } = useAssessmentList({ risk_level: "critical", limit: 0 });

  const chartData = [
    { name: "Low", value: lowData?.total ?? 0 },
    { name: "Moderate", value: modData?.total ?? 0 },
    { name: "High", value: highData?.total ?? 0 },
    { name: "Critical", value: critData?.total ?? 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-gray-900">Risk Distribution</h2>
      </div>

      <div className="flex h-56 items-center justify-center px-5 py-4">
        {isLoading ? (
          <Skeleton className="h-40 w-40 rounded-full" />
        ) : chartData.length === 0 ? (
          <p className="text-sm text-gray-400">No completed assessments yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={RISK_COLORS[entry.name]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  fontSize: "12px",
                  border: "1px solid #e5e7eb",
                  borderRadius: "6px",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                }}
              />
              <Legend
                iconSize={10}
                iconType="circle"
                wrapperStyle={{ fontSize: "12px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
