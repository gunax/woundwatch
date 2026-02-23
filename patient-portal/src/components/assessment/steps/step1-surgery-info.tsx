/**
 * Step 1: Surgery Information
 * Collects surgery type, date, and wound location
 */

'use client';

import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getTodayString } from '@/lib/utils';

const step1Schema = z.object({
  surgery_type: z.string().min(1, 'Surgery type is required').transform(v => v.trim()),
  surgery_date: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format')
    .refine(
      date => new Date(date) <= new Date(),
      'Surgery date cannot be in the future'
    ),
  wound_location: z.string().min(1, 'Wound location is required').transform(v => v.trim()),
});

export type Step1Data = z.infer<typeof step1Schema>;

interface Step1Props {
  defaultValues?: Partial<Step1Data>;
  onValid: (data: Step1Data) => void;
  onInvalid: () => void;
}

export function Step1SurgeryInfo({ defaultValues, onValid, onInvalid }: Step1Props) {
  const form = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    mode: 'onChange',
    defaultValues: defaultValues || {
      surgery_type: '',
      surgery_date: '',
      wound_location: '',
    },
  });

  const { register, formState: { errors, isValid }, getValues, control } = form;

  // Watch individual fields so the effect re-runs on every change, not just
  // when isValid flips. This prevents stale values in the store when the user
  // edits a field while the form is already valid.
  const surgery_type = useWatch({ control, name: 'surgery_type' });
  const surgery_date = useWatch({ control, name: 'surgery_date' });
  const wound_location = useWatch({ control, name: 'wound_location' });

  useEffect(() => {
    if (isValid) {
      onValid(getValues());
    } else {
      onInvalid();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surgery_type, surgery_date, wound_location, isValid]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Surgery Information</CardTitle>
        <CardDescription>
          Tell us about your recent surgery
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Surgery Type */}
        <div className="space-y-2">
          <Label htmlFor="surgery_type">
            Type of Surgery <span className="text-destructive">*</span>
          </Label>
          <Input
            id="surgery_type"
            placeholder="e.g., Appendectomy, Knee replacement"
            {...register('surgery_type')}
            aria-invalid={!!errors.surgery_type}
          />
          {errors.surgery_type && (
            <p className="text-sm text-destructive">{errors.surgery_type.message}</p>
          )}
        </div>

        {/* Surgery Date */}
        <div className="space-y-2">
          <Label htmlFor="surgery_date">
            Date of Surgery <span className="text-destructive">*</span>
          </Label>
          <Input
            id="surgery_date"
            type="date"
            max={getTodayString()}
            {...register('surgery_date')}
            aria-invalid={!!errors.surgery_date}
          />
          {errors.surgery_date && (
            <p className="text-sm text-destructive">{errors.surgery_date.message}</p>
          )}
        </div>

        {/* Wound Location */}
        <div className="space-y-2">
          <Label htmlFor="wound_location">
            Wound Location <span className="text-destructive">*</span>
          </Label>
          <Input
            id="wound_location"
            placeholder="e.g., Abdomen, Right knee"
            {...register('wound_location')}
            aria-invalid={!!errors.wound_location}
          />
          {errors.wound_location && (
            <p className="text-sm text-destructive">{errors.wound_location.message}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
