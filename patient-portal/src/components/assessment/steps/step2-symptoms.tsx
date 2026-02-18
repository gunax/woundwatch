/**
 * Step 2: Symptoms
 * Collects symptom information: redness, swelling, discharge, fever, pain level
 */

'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

const symptomsSchema = z.object({
  redness: z.boolean(),
  swelling: z.boolean(),
  discharge: z.boolean(),
  fever: z.boolean(),
  pain_level: z.number().int().min(0).max(10),
});

export type Step2Data = z.infer<typeof symptomsSchema>;

interface Step2Props {
  defaultValues?: Partial<Step2Data>;
  onValid: (data: Step2Data) => void;
  onInvalid: () => void;
}

export function Step2Symptoms({ defaultValues, onValid, onInvalid }: Step2Props) {
  const {
    control,
    formState: { isValid },
    watch,
  } = useForm<Step2Data>({
    resolver: zodResolver(symptomsSchema),
    mode: 'onChange',
    defaultValues: defaultValues || {
      redness: false,
      swelling: false,
      discharge: false,
      fever: false,
      pain_level: 0,
    },
  });

  const painLevel = watch('pain_level');

  // Notify parent whenever validation state changes
  useEffect(() => {
    if (isValid) {
      onValid({
        redness: watch('redness'),
        swelling: watch('swelling'),
        discharge: watch('discharge'),
        fever: watch('fever'),
        pain_level: watch('pain_level'),
      });
    } else {
      onInvalid();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isValid]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Current Symptoms</CardTitle>
        <CardDescription>
          Check any symptoms you are currently experiencing
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Symptom Checkboxes */}
        <div className="space-y-4">
          <Controller
            control={control}
            name="redness"
            render={({ field }) => (
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="redness"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                <Label
                  htmlFor="redness"
                  className="text-base font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Redness around the wound
                </Label>
              </div>
            )}
          />

          <Controller
            control={control}
            name="swelling"
            render={({ field }) => (
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="swelling"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                <Label
                  htmlFor="swelling"
                  className="text-base font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Swelling or puffiness
                </Label>
              </div>
            )}
          />

          <Controller
            control={control}
            name="discharge"
            render={({ field }) => (
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="discharge"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                <Label
                  htmlFor="discharge"
                  className="text-base font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Discharge or pus
                </Label>
              </div>
            )}
          />

          <Controller
            control={control}
            name="fever"
            render={({ field }) => (
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="fever"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                <Label
                  htmlFor="fever"
                  className="text-base font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Fever or chills
                </Label>
              </div>
            )}
          />
        </div>

        {/* Pain Level Slider */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="pain_level">Pain Level</Label>
            <span className="text-2xl font-bold text-primary">{painLevel}</span>
          </div>

          <Controller
            control={control}
            name="pain_level"
            render={({ field }) => (
              <Slider
                id="pain_level"
                min={0}
                max={10}
                step={1}
                value={[field.value]}
                onValueChange={(value) => field.onChange(value[0])}
                className="w-full"
              />
            )}
          />

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0 - No pain</span>
            <span>10 - Severe pain</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
