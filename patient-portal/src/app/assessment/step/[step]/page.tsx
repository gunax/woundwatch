/**
 * Dynamic step router for 5-step assessment form
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAssessmentStore } from '@/lib/store/assessment.store';
import { usePatientStore } from '@/lib/store/patient.store';
import { useSubmitAssessment } from '@/lib/hooks/use-assessment';
import { FormNavigation } from '@/components/assessment/form-navigation';
import { Step1SurgeryInfo, type Step1Data } from '@/components/assessment/steps/step1-surgery-info';
import { Step2Symptoms, type Step2Data } from '@/components/assessment/steps/step2-symptoms';
import { Step3MedicalHistory, type Step3Data } from '@/components/assessment/steps/step3-medical-history';
import { Step4Photos, type Step4Data } from '@/components/assessment/steps/step4-photos';
import { Step5Review } from '@/components/assessment/steps/step5-review';
import { daysBetween } from '@/lib/utils';
import { toast } from 'sonner';

export default function StepPage() {
  const router = useRouter();
  const params = useParams();
  const step = parseInt(params.step as string);

  const patientId = usePatientStore((state) => state.patientId);
  const { formData, currentStep, updateFormData, setCurrentStep } = useAssessmentStore();
  const { mutateAsync: submitAssessment, isPending: isSubmitting } = useSubmitAssessment();

  const [isStepValid, setIsStepValid] = useState(false);

  // Validate step number
  useEffect(() => {
    if (step < 1 || step > 5 || isNaN(step)) {
      router.replace('/assessment/step/1');
      return;
    }

    // Update store
    setCurrentStep(step);

    // Step 5 (Review) is always valid since it's just displaying data
    if (step === 5) {
      setIsStepValid(true);
    }
  }, [step, setCurrentStep, router]);

  // Navigation handlers
  const goToNextStep = () => {
    if (step < 5) {
      router.push(`/assessment/step/${step + 1}`);
    }
  };

  const goToPreviousStep = () => {
    if (step > 1) {
      router.push(`/assessment/step/${step - 1}`);
    }
  };

  // Step validation handlers
  const handleStep1Valid = (data: Step1Data) => {
    updateFormData(data);
    setIsStepValid(true);
  };

  const handleStep2Valid = (data: Step2Data) => {
    updateFormData({ symptoms: data });
    setIsStepValid(true);
  };

  const handleStep3Valid = (data: Step3Data) => {
    updateFormData(data);
    setIsStepValid(true);
  };

  const handleStep4Valid = (data: Step4Data) => {
    updateFormData(data);
    setIsStepValid(true);
  };

  const handleStepInvalid = () => {
    setIsStepValid(false);
  };

  // Submit handler
  const handleSubmit = async () => {
    try {
      // Validate required fields
      if (!formData.surgery_type || !formData.surgery_date || !formData.wound_location) {
        toast.error('Please complete all required fields');
        router.push('/assessment/step/1');
        return;
      }

      if (!formData.symptoms) {
        toast.error('Please complete symptoms information');
        router.push('/assessment/step/2');
        return;
      }

      if (!formData.images || formData.images.length === 0) {
        toast.error('Please upload at least one photo');
        router.push('/assessment/step/4');
        return;
      }

      // Calculate days_post_surgery
      const days_post_surgery = daysBetween(formData.surgery_date!);

      // Build questionnaire
      const questionnaire = {
        patient_id: patientId,
        surgery_type: formData.surgery_type,
        surgery_date: formData.surgery_date,
        wound_location: formData.wound_location,
        symptoms: formData.symptoms,
        days_post_surgery,
        antibiotics_taken: formData.antibiotics_taken ?? false,
        chronic_conditions: formData.chronic_conditions || [],
        notes: formData.notes,
      };

      // Submit assessment
      const response = await submitAssessment({
        images: formData.images,
        questionnaire,
      });

      // Store assessment ID
      updateFormData({ assessmentId: response.assessment_id });

      // Show success message
      toast.success('Assessment submitted successfully!');

      // Redirect to results page
      router.push(`/result/${response.assessment_id}`);
    } catch (error) {
      console.error('Submission error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to submit assessment');
    }
  };

  // Render step component
  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <Step1SurgeryInfo
            defaultValues={{
              surgery_type: formData.surgery_type,
              surgery_date: formData.surgery_date,
              wound_location: formData.wound_location,
            }}
            onValid={handleStep1Valid}
            onInvalid={handleStepInvalid}
          />
        );

      case 2:
        return (
          <Step2Symptoms
            defaultValues={formData.symptoms}
            onValid={handleStep2Valid}
            onInvalid={handleStepInvalid}
          />
        );

      case 3:
        return (
          <Step3MedicalHistory
            defaultValues={{
              antibiotics_taken: formData.antibiotics_taken,
              chronic_conditions: formData.chronic_conditions,
              notes: formData.notes,
            }}
            onValid={handleStep3Valid}
            onInvalid={handleStepInvalid}
          />
        );

      case 4:
        return (
          <Step4Photos
            defaultValues={{ images: formData.images || [] }}
            onValid={handleStep4Valid}
            onInvalid={handleStepInvalid}
          />
        );

      case 5:
        return <Step5Review formData={formData} />;

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {renderStep()}

      <FormNavigation
        currentStep={step}
        totalSteps={5}
        onBack={goToPreviousStep}
        onNext={goToNextStep}
        onSubmit={handleSubmit}
        isNextDisabled={!isStepValid}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
