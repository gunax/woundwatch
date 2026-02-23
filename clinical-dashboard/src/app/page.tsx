"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { RiskChart } from "@/components/dashboard/risk-chart";
import { RecentActivity } from "@/components/dashboard/recent-activity";

export default function DashboardPage() {
  return (
    <DashboardShell
      title="Dashboard"
      description="Overview of SSI risk assessments"
    >
      <StatsCards />
      <div className="grid gap-6 lg:grid-cols-2">
        <RiskChart />
        <RecentActivity />
      </div>
    </DashboardShell>
  );
}
