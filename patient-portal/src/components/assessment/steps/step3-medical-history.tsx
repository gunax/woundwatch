/**
 * Step 3: Medical History
 * Collects antibiotics usage, chronic conditions, and notes
 */

'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';

const medicalHistorySchema = z.object({
  antibiotics_taken: z.boolean(),
  chronic_conditions: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

export type Step3Data = z.infer<typeof medicalHistorySchema>;

const COMMON_CONDITIONS = [
  'Diabetes',
  'Heart disease',
  'High blood pressure',
  'Obesity',
  'Immune disorder',
  'Smoking',
];

interface Step3Props {
  defaultValues?: Partial<Step3Data>;
  onValid: (data: Step3Data) => void;
  onInvalid: () => void;
}

export function Step3MedicalHistory({ defaultValues, onValid, onInvalid }: Step3Props) {
  const {
    control,
    register,
    formState: { isValid },
    watch,
  } = useForm<Step3Data>({
    resolver: zodResolver(medicalHistorySchema),
    mode: 'onChange',
    defaultValues: defaultValues || {
      antibiotics_taken: false,
      chronic_conditions: [],
      notes: '',
    },
  });

  const chronicConditions = watch('chronic_conditions');

  // Notify parent whenever validation state changes
  useEffect(() => {
    if (isValid) {
      onValid({
        antibiotics_taken: watch('antibiotics_taken'),
        chronic_conditions: watch('chronic_conditions'),
        notes: watch('notes'),
      });
    } else {
      onInvalid();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isValid]);

  const toggleCondition = (condition: string) => {
    const current = chronicConditions || [];
    const newConditions = current.includes(condition)
      ? current.filter(c => c !== condition)
      : [...current, condition];
    return newConditions;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Medical History</CardTitle>
        <CardDescription>
          Help us understand your medical background
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Antibiotics */}
        <div className="space-y-3">
          <Label>
            Have you taken antibiotics since your surgery? <span className="text-destructive">*</span>
          </Label>
          <Controller
            control={control}
            name="antibiotics_taken"
            render={({ field }) => (
              <RadioGroup
                value={field.value ? 'yes' : 'no'}
                onValueChange={(value) => field.onChange(value === 'yes')}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="antibiotics_yes" />
                  <Label htmlFor="antibiotics_yes" className="font-normal">
                    Yes, I have taken antibiotics
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="antibiotics_no" />
                  <Label htmlFor="antibiotics_no" className="font-normal">
                    No, I have not taken antibiotics
                  </Label>
                </div>
              </RadioGroup>
            )}
          />
        </div>

        {/* Chronic Conditions */}
        <div className="space-y-3">
          <Label>
            Do you have any of these chronic conditions?
          </Label>
          <p className="text-sm text-muted-foreground">
            Select all that apply (optional)
          </p>

          <Controller
            control={control}
            name="chronic_conditions"
            render={({ field }) => (
              <div className="space-y-3">
                {COMMON_CONDITIONS.map((condition) => (
                  <div key={condition} className="flex items-center space-x-3">
                    <Checkbox
                      id={`condition_${condition}`}
                      checked={(field.value || []).includes(condition)}
                      onCheckedChange={() => field.onChange(toggleCondition(condition))}
                    />
                    <Label
                      htmlFor={`condition_${condition}`}
                      className="text-base font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {condition}
                    </Label>
                  </div>
                ))}
              </div>
            )}
          />
        </div>

        {/* Additional Notes */}
        <div className="space-y-2">
          <Label htmlFor="notes">
            Additional Notes (Optional)
          </Label>
          <Textarea
            id="notes"
            placeholder="Any other relevant information about your health or the wound..."
            rows={4}
            {...register('notes')}
          />
          <p className="text-xs text-muted-foreground">
            Include any allergies, medications, or concerns
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
