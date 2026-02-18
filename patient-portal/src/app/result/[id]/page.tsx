/**
 * Results page with polling
 * Displays assessment results with risk analysis
 */

'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAssessment } from '@/lib/hooks/use-assessment';
import { Header } from '@/components/layout/header';
import { MobileContainer } from '@/components/layout/mobile-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { RiskBadge } from '@/components/assessment/risk-badge';
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Image as ImageIcon,
  FileText,
  Home,
} from 'lucide-react';

export default function ResultPage() {
  const params = useParams();
  const router = useRouter();
  const assessmentId = params.id as string;

  const { data: assessment, isLoading, error } = useAssessment(assessmentId);

  // Loading state (initial fetch)
  if (isLoading) {
    return (
      <>
        <Header title="Assessment Results" showBack />
        <MobileContainer>
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="mt-4 text-lg font-medium">Loading assessment...</p>
            </CardContent>
          </Card>
        </MobileContainer>
      </>
    );
  }

  // Error state
  if (error) {
    return (
      <>
        <Header title="Assessment Results" showBack />
        <MobileContainer>
          <Card className="border-destructive">
            <CardHeader>
              <div className="flex items-center gap-2 text-destructive">
                <XCircle className="h-6 w-6" />
                <CardTitle>Error Loading Results</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                {error instanceof Error ? error.message : 'Failed to load assessment results'}
              </p>
              <div className="flex gap-3">
                <Button onClick={() => router.back()} variant="outline">
                  Go Back
                </Button>
                <Button onClick={() => window.location.reload()}>
                  Try Again
                </Button>
              </div>
            </CardContent>
          </Card>
        </MobileContainer>
      </>
    );
  }

  // Processing state (polling in progress)
  if (assessment?.status === 'processing') {
    return (
      <>
        <Header title="Assessment Results" />
        <MobileContainer>
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-16 w-16 animate-spin text-primary" />
              <p className="mt-6 text-xl font-medium">Analyzing your assessment...</p>
              <p className="mt-2 text-sm text-muted-foreground">
                This may take 10-30 seconds
              </p>
              <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
                <div className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                <span>Processing images and medical data</span>
              </div>
            </CardContent>
          </Card>
        </MobileContainer>
      </>
    );
  }

  // Failed state
  if (assessment?.status === 'failed') {
    return (
      <>
        <Header title="Assessment Results" showBack />
        <MobileContainer>
          <Card className="border-destructive">
            <CardHeader>
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-6 w-6" />
                <CardTitle>Assessment Failed</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                {assessment.error_message || 'An error occurred during analysis'}
              </p>
              <p className="text-sm text-muted-foreground">
                Please try submitting a new assessment. If the problem persists, contact support.
              </p>
              <Link href="/">
                <Button>
                  <Home className="mr-2 h-4 w-4" />
                  Start New Assessment
                </Button>
              </Link>
            </CardContent>
          </Card>
        </MobileContainer>
      </>
    );
  }

  // Completed state - display results
  const risk = assessment?.risk_assessment;

  if (!risk) {
    return null;
  }

  return (
    <>
      <Header title="Assessment Results" showBack />
      <MobileContainer>
        <div className="space-y-6">
          {/* Critical Alert Banner */}
          {risk.requires_immediate_attention && (
            <Card className="border-2 border-red-500 bg-red-50 dark:bg-red-950/20">
              <CardContent className="pt-6">
                <div className="flex gap-3">
                  <AlertTriangle className="h-6 w-6 shrink-0 text-red-600 dark:text-red-500" />
                  <div className="space-y-2">
                    <p className="font-semibold text-red-900 dark:text-red-100">
                      IMMEDIATE ATTENTION REQUIRED
                    </p>
                    <p className="text-sm text-red-800 dark:text-red-200">
                      Based on your assessment, you should seek medical attention immediately.
                      Contact your healthcare provider or visit an urgent care facility.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Risk Summary Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl">Risk Assessment</CardTitle>
                <RiskBadge level={risk.risk_level} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Infection Risk Score</p>
                <div className="mt-2 flex items-end gap-2">
                  <p className="text-4xl font-bold text-primary">
                    {risk.risk_score.toFixed(1)}%
                  </p>
                  <p className="mb-1 text-muted-foreground">risk of infection</p>
                </div>
              </div>

              {/* Risk Score Bar */}
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-green-500 via-yellow-500 via-orange-500 to-red-500"
                  style={{ width: `${risk.risk_score}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Clinical Findings */}
          {risk.findings && risk.findings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5" />
                  Clinical Findings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {risk.findings.map((finding, index) => (
                    <li key={index} className="flex gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <span className="text-sm">{finding}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {risk.recommendations && risk.recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertCircle className="h-5 w-5" />
                  Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {risk.recommendations.map((recommendation, index) => (
                    <li key={index} className="flex gap-3">
                      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {index + 1}
                      </div>
                      <span className="text-sm">{recommendation}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Clinical Notes */}
          {risk.clinical_notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Clinical Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{risk.clinical_notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Submitted Images */}
          {assessment.image_urls && assessment.image_urls.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ImageIcon className="h-5 w-5" />
                  Submitted Images
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                  {assessment.image_urls.map((url, index) => (
                    <div
                      key={index}
                      className="aspect-square overflow-hidden rounded-lg border"
                    >
                      <img
                        src={url}
                        alt={`Wound photo ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Assessment Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Assessment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-muted-foreground">Assessment ID</p>
                <p className="font-mono text-xs">{assessment.assessment_id}</p>
              </div>
              <Separator />
              <div>
                <p className="text-muted-foreground">Submitted</p>
                <p>{new Date(assessment.submitted_at).toLocaleString()}</p>
              </div>
              {assessment.completed_at && (
                <>
                  <Separator />
                  <div>
                    <p className="text-muted-foreground">Completed</p>
                    <p>{new Date(assessment.completed_at).toLocaleString()}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Medical Disclaimer */}
          <Card className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-500" />
                <div className="space-y-1 text-sm">
                  <p className="font-medium text-amber-900 dark:text-amber-100">
                    Important Medical Disclaimer
                  </p>
                  <p className="text-amber-800 dark:text-amber-200">
                    This assessment is for informational purposes only and does not replace
                    professional medical advice, diagnosis, or treatment. Always seek the advice
                    of your physician or other qualified health provider with any questions you
                    may have regarding a medical condition.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-3">
            <Link href="/" className="flex-1">
              <Button variant="outline" className="w-full">
                <Home className="mr-2 h-4 w-4" />
                Home
              </Button>
            </Link>
            <Link href="/assessment/step/1" className="flex-1">
              <Button className="w-full">New Assessment</Button>
            </Link>
          </div>
        </div>
      </MobileContainer>
    </>
  );
}
