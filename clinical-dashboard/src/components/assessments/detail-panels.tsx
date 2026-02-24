"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { RiskBadge } from "@/components/shared/risk-badge";
import { formatDateTime } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssessmentResponse } from "@/lib/schemas/assessment";

interface DetailPanelsProps {
  assessment: AssessmentResponse;
}

const STATUS_COLOR: Record<string, string> = {
  processing: "text-amber-700 bg-amber-50 border-amber-200",
  completed: "text-green-700 bg-green-50 border-green-200",
  failed: "text-red-700 bg-red-50 border-red-200",
};

export function DetailPanels({ assessment }: DetailPanelsProps) {
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const risk = assessment.risk_assessment;
  const q = assessment.questionnaire;

  return (
    <div className="space-y-5">
      {/* Critical alert banner */}
      {risk?.requires_immediate_attention && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="text-sm font-semibold">Requires Immediate Attention</p>
            <p className="text-sm text-red-700">
              This assessment has been flagged as requiring urgent clinical review.
            </p>
          </div>
        </div>
      )}

      <Tabs defaultValue="overview">
        <TabsList className="border-b border-gray-200 bg-transparent p-0 h-auto rounded-none w-full justify-start gap-0">
          {["overview", "questionnaire", "images", "clinical"].map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="rounded-none border-b-2 border-transparent px-4 py-2 text-sm font-medium text-gray-500 capitalize data-[state=active]:border-blue-600 data-[state=active]:text-blue-700 data-[state=active]:shadow-none data-[state=active]:bg-transparent"
            >
              {tab === "images"
                ? `Images (${assessment.images.length})`
                : tab === "clinical"
                  ? "Clinical Notes"
                  : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="mt-5 space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            {/* Risk Assessment card */}
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-gray-400">
                Risk Assessment
              </h3>
              {risk ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Risk Level</span>
                    <RiskBadge level={risk.risk_level} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Risk Score</span>
                    <span className="font-mono text-sm font-semibold text-gray-900">
                      {risk.risk_score.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={cn(
                        "h-1.5 rounded-full",
                        risk.risk_score >= 0.75
                          ? "bg-red-500"
                          : risk.risk_score >= 0.5
                            ? "bg-orange-500"
                            : risk.risk_score >= 0.25
                              ? "bg-amber-400"
                              : "bg-green-500"
                      )}
                      style={{ width: `${Math.min(risk.risk_score * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400">Risk assessment not yet available</p>
              )}
            </div>

            {/* Details card */}
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-gray-400">
                Details
              </h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Status</span>
                  <span
                    className={cn(
                      "rounded border px-2 py-0.5 text-xs font-medium",
                      STATUS_COLOR[assessment.status] ?? "text-gray-600 bg-gray-50 border-gray-200"
                    )}
                  >
                    {assessment.status.charAt(0).toUpperCase() + assessment.status.slice(1)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Submitted</span>
                  <span className="text-gray-800">{formatDateTime(assessment.submitted_at)}</span>
                </div>
                {assessment.completed_at && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Completed</span>
                    <span className="text-gray-800">{formatDateTime(assessment.completed_at)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Images</span>
                  <span className="text-gray-800">{assessment.images.length}</span>
                </div>
              </div>
            </div>
          </div>

          {risk && (
            <div className="grid gap-5 md:grid-cols-2">
              {/* Findings */}
              <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Findings
                </h3>
                <ul className="space-y-2">
                  {risk.findings.map((finding, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400" />
                      {finding}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommendations */}
              <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Recommendations
                </h3>
                <ul className="space-y-2">
                  {risk.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Questionnaire Tab */}
        <TabsContent value="questionnaire" className="mt-5">
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Surgery Information
            </h3>
            <div className="divide-y divide-gray-100">
              <Row label="Surgery Type" value={q.surgery_type} />
              <Row label="Surgery Date" value={q.surgery_date} />
              <Row label="Wound Location" value={q.wound_location} />
              <Row label="Days Post-Surgery" value={String(q.days_post_surgery)} />
            </div>
          </div>
        </TabsContent>

        {/* Images Tab */}
        <TabsContent value="images" className="mt-5">
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            {assessment.images.length === 0 ? (
              <p className="text-sm text-gray-400">No images uploaded</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                {assessment.images.map((img) => (
                  <button
                    key={img.image_id}
                    className="group overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
                    onClick={() => img.url && setEnlargedImage(img.url)}
                  >
                    {img.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img.url}
                        alt={`Wound image ${img.index + 1}`}
                        className="aspect-square w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex aspect-square items-center justify-center text-xs text-gray-400">
                        No URL
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Dialog open={!!enlargedImage} onOpenChange={() => setEnlargedImage(null)}>
            <DialogContent className="max-w-3xl">
              {enlargedImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={enlargedImage}
                  alt="Enlarged wound image"
                  className="max-h-[80vh] w-full object-contain"
                />
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Clinical Notes Tab */}
        <TabsContent value="clinical" className="mt-5 space-y-5">
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
              AI Clinical Notes
            </h3>
            {risk ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                {risk.clinical_notes}
              </p>
            ) : (
              <p className="text-sm text-gray-400">Clinical notes not yet available</p>
            )}
          </div>

          {assessment.model_metadata && (
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-gray-400">
                Model Metadata
              </h3>
              <div className="divide-y divide-gray-100">
                <Row label="Model Version" value={assessment.model_metadata.model_version} />
                <Row
                  label="Inference Time"
                  value={`${assessment.model_metadata.inference_time_seconds.toFixed(2)}s`}
                />
                {assessment.model_metadata.prompt_tokens != null && (
                  <Row
                    label="Prompt Tokens"
                    value={String(assessment.model_metadata.prompt_tokens)}
                  />
                )}
                {assessment.model_metadata.generated_tokens != null && (
                  <Row
                    label="Generated Tokens"
                    value={String(assessment.model_metadata.generated_tokens)}
                  />
                )}
              </div>
            </div>
          )}

          {assessment.error_message && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-5">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-700">
                <XCircle className="h-4 w-4" />
                Processing Error
              </div>
              <p className="text-sm text-red-600">{assessment.error_message}</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2.5 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800">{value}</span>
    </div>
  );
}
