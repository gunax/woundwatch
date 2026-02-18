/**
 * Visual progress indicator for 5-step assessment
 * Shows progress bar and step checkmarks
 */

'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface StepProgressProps {
  currentStep: number;
  totalSteps?: number;
  completedSteps?: number[];
}

const STEP_LABELS = [
  'Surgery Info',
  'Symptoms',
  'Medical History',
  'Photos',
  'Review',
];

export function StepProgress({
  currentStep,
  totalSteps = 5,
  completedSteps = [],
}: StepProgressProps) {
  const progressPercentage = (currentStep / totalSteps) * 100;

  return (
    <div className="w-full space-y-4">
      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Step {currentStep} of {totalSteps}</span>
          <span>{Math.round(progressPercentage)}% Complete</span>
        </div>
        <Progress value={progressPercentage} className="h-2" />
      </div>

      {/* Step indicators */}
      <div className="flex items-center justify-between">
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNumber = index + 1;
          const isCompleted = completedSteps.includes(stepNumber);
          const isCurrent = stepNumber === currentStep;
          const isPast = stepNumber < currentStep;

          return (
            <div
              key={stepNumber}
              className="flex flex-col items-center gap-2"
            >
              {/* Circle indicator */}
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors',
                  {
                    'border-primary bg-primary text-primary-foreground':
                      isCurrent || isPast,
                    'border-muted-foreground/30 bg-background text-muted-foreground':
                      !isCurrent && !isPast,
                  }
                )}
              >
                {isCompleted || isPast ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-medium">{stepNumber}</span>
                )}
              </div>

              {/* Step label (hidden on very small screens) */}
              <span
                className={cn(
                  'hidden text-xs sm:block',
                  {
                    'font-medium text-foreground': isCurrent,
                    'text-muted-foreground': !isCurrent,
                  }
                )}
              >
                {STEP_LABELS[index]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
