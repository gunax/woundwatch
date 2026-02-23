"use client";

import Image from "next/image";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { RiskBadge } from "@/components/shared/risk-badge";
import { formatDateTime } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { AssessmentResponse } from "@/lib/schemas/assessment";

interface DetailPanelsProps {
  assessment: AssessmentResponse;
}

export function DetailPanels({ assessment }: DetailPanelsProps) {
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const risk = assessment.risk_assessment;
  const q = assessment.questionnaire;

  return (
    <div className="space-y-6">
      {/* Critical alert banner */}
      {risk?.requires_immediate_attention && (
        <div className="flex items-center gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Requires Immediate Attention</p>
            <p className="text-sm">
              This assessment has been flagged as requiring urgent clinical
              review.
            </p>
          </div>
        </div>
      )}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="questionnaire">Questionnaire</TabsTrigger>
          <TabsTrigger value="images">
            Images ({assessment.images.length})
          </TabsTrigger>
          <TabsTrigger value="clinical">Clinical Notes</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Risk Assessment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {risk ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Risk Level
                      </span>
                      <RiskBadge level={risk.risk_level} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Risk Score
                      </span>
                      <span className="font-mono font-semibold">
                        {risk.risk_score.toFixed(2)}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-primary"
                          style={{
                            width: `${Math.min(risk.risk_score * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Risk assessment not yet available
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge
                    variant={
                      assessment.status === "completed"
                        ? "default"
                        : assessment.status === "failed"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {assessment.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Submitted</span>
                  <span>{formatDateTime(assessment.submitted_at)}</span>
                </div>
                {assessment.completed_at && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Completed</span>
                    <span>{formatDateTime(assessment.completed_at)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Images</span>
                  <span>{assessment.images.length}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {risk && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Findings</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {risk.findings.map((finding, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <span className="mt-0.5 text-muted-foreground">•</span>
                        {finding}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {risk.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Questionnaire Tab */}
        <TabsContent value="questionnaire" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Surgery Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row label="Surgery Type" value={q.surgery_type} />
              <Row label="Surgery Date" value={q.surgery_date} />
              <Row label="Wound Location" value={q.wound_location} />
              <Row
                label="Days Post-Surgery"
                value={String(q.days_post_surgery)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Symptoms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <SymptomRow label="Redness" active={q.symptoms.redness} />
              <SymptomRow label="Swelling" active={q.symptoms.swelling} />
              <SymptomRow label="Discharge" active={q.symptoms.discharge} />
              <SymptomRow label="Fever" active={q.symptoms.fever} />
              <Row label="Pain Level" value={`${q.symptoms.pain_level} / 10`} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Medical History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row
                label="Antibiotics Taken"
                value={q.antibiotics_taken ? "Yes" : "No"}
              />
              <Row
                label="Chronic Conditions"
                value={
                  q.chronic_conditions.length > 0
                    ? q.chronic_conditions.join(", ")
                    : "None"
                }
              />
              {q.notes && <Row label="Notes" value={q.notes} />}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Images Tab */}
        <TabsContent value="images">
          <Card>
            <CardContent className="pt-6">
              {assessment.images.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No images uploaded
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {assessment.images.map((img) => (
                    <button
                      key={img.image_id}
                      className="group relative aspect-square overflow-hidden rounded-lg border bg-muted"
                      onClick={() => img.url && setEnlargedImage(img.url)}
                    >
                      {img.url ? (
                        <Image
                          src={img.url}
                          alt={`Wound image ${img.index + 1}`}
                          fill
                          className="object-cover transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                          No URL
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Dialog
            open={!!enlargedImage}
            onOpenChange={() => setEnlargedImage(null)}
          >
            <DialogContent className="max-w-3xl">
              {enlargedImage && (
                <div className="relative aspect-video w-full">
                  <Image
                    src={enlargedImage}
                    alt="Enlarged wound image"
                    fill
                    className="object-contain"
                  />
                </div>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Clinical Notes Tab */}
        <TabsContent value="clinical" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">AI Clinical Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {risk ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {risk.clinical_notes}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Clinical notes not yet available
                </p>
              )}
            </CardContent>
          </Card>

          {assessment.model_metadata && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Model Metadata</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <Row
                  label="Model Version"
                  value={assessment.model_metadata.model_version}
                />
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
              </CardContent>
            </Card>
          )}

          {assessment.error_message && (
            <Card className="border-red-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm text-red-600">
                  <XCircle className="h-4 w-4" />
                  Error
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-red-600">
                  {assessment.error_message}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function SymptomRow({ label, active }: { label: string; active: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      {active ? (
        <Badge variant="destructive" className="text-xs">
          Yes
        </Badge>
      ) : (
        <span className="text-muted-foreground">No</span>
      )}
    </div>
  );
}
