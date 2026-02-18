/**
 * Welcome screen / Landing page
 * Entry point for the patient assessment
 */

'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MobileContainer } from '@/components/layout/mobile-container';
import { Header } from '@/components/layout/header';
import { Stethoscope, Camera, FileText, CheckCircle2, AlertCircle } from 'lucide-react';

export default function HomePage() {
  return (
    <>
      <Header title="SSI Assessment" />
      <MobileContainer className="py-8">
        <div className="space-y-6">
          {/* Hero Card */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Stethoscope className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-2xl">
                Surgical Site Infection Assessment
              </CardTitle>
              <CardDescription className="text-base">
                AI-powered wound analysis to help monitor your surgical recovery
              </CardDescription>
            </CardHeader>
          </Card>

          {/* How It Works */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">How It Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium">Answer Questions</h3>
                  <p className="text-sm text-muted-foreground">
                    Provide information about your surgery and current symptoms
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Camera className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium">Take Photos</h3>
                  <p className="text-sm text-muted-foreground">
                    Capture 1-3 clear images of your surgical wound
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium">Get Results</h3>
                  <p className="text-sm text-muted-foreground">
                    Receive AI-powered infection risk assessment and recommendations
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Important Notice */}
          <Card className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-500" />
                <div className="space-y-2 text-sm">
                  <p className="font-medium text-amber-900 dark:text-amber-100">
                    Important Medical Disclaimer
                  </p>
                  <ul className="list-inside list-disc space-y-1 text-amber-800 dark:text-amber-200">
                    <li>This assessment is for informational purposes only</li>
                    <li>It does not replace professional medical advice</li>
                    <li>If you experience severe symptoms, seek immediate medical attention</li>
                    <li>Always consult with your healthcare provider about your recovery</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Start Button */}
          <Link href="/assessment/step/1" className="block">
            <Button size="lg" className="h-14 w-full text-lg">
              Start Assessment
            </Button>
          </Link>

          {/* Time Estimate */}
          <p className="text-center text-sm text-muted-foreground">
            Takes approximately 3-5 minutes to complete
          </p>
        </div>
      </MobileContainer>
    </>
  );
}
