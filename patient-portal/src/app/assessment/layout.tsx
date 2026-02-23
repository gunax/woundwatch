/**
 * Assessment layout with progress indicator
 */

'use client';

import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { MobileContainer } from '@/components/layout/mobile-container';
import { StepProgress } from '@/components/assessment/step-progress';
import { useAssessmentStore } from '@/lib/store/assessment.store';

export default function AssessmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const currentStep = useAssessmentStore((state) => state.currentStep);

  // Extract step number from pathname if available
  const stepMatch = pathname.match(/\/step\/(\d+)/);
  const displayStep = stepMatch ? parseInt(stepMatch[1]) : currentStep;

  // Determine completed steps
  const completedSteps = Array.from({ length: displayStep - 1 }, (_, i) => i + 1);

  return (
    <>
      <Header
        title="Wound Assessment"
        showBack={displayStep > 1}
      />
      <MobileContainer>
        <div className="space-y-6">
          <StepProgress
            currentStep={displayStep}
            totalSteps={3}
            completedSteps={completedSteps}
          />
          {children}
        </div>
      </MobileContainer>
    </>
  );
}
