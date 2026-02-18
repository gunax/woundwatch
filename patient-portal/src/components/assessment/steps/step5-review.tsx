/**
 * Step 5: Review & Submit
 * Display all collected data for review before submission
 */

'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { daysBetween, formatFileSize } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, Calendar, MapPin, Pill, Stethoscope, Image as ImageIcon } from 'lucide-react';
import type { FormData } from '@/lib/store/assessment.store';

interface Step5Props {
  formData: FormData;
}

export function Step5Review({ formData }: Step5Props) {
  const {
    surgery_type,
    surgery_date,
    wound_location,
    symptoms,
    antibiotics_taken,
    chronic_conditions,
    notes,
    images,
  } = formData;

  const daysPostSurgery = surgery_date ? daysBetween(surgery_date) : 0;

  const activeSymptoms = symptoms
    ? Object.entries(symptoms)
        .filter(([key, value]) => key !== 'pain_level' && value === true)
        .map(([key]) => key.replace('_', ' '))
    : [];

  return (
    <div className="space-y-4">
      {/* Surgery Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Stethoscope className="h-5 w-5" />
            Surgery Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm text-muted-foreground">Type of Surgery</p>
            <p className="font-medium">{surgery_type || 'Not specified'}</p>
          </div>

          <Separator />

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">Surgery Date</p>
              <p className="font-medium">
                {surgery_date || 'Not specified'}
                {surgery_date && (
                  <span className="ml-2 text-sm text-muted-foreground">
                    ({daysPostSurgery} {daysPostSurgery === 1 ? 'day' : 'days'} ago)
                  </span>
                )}
              </p>
            </div>
          </div>

          <Separator />

          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">Wound Location</p>
              <p className="font-medium">{wound_location || 'Not specified'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Symptoms */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertCircle className="h-5 w-5" />
            Current Symptoms
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {activeSymptoms.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {activeSymptoms.map((symptom) => (
                <Badge key={symptom} variant="secondary">
                  {symptom.charAt(0).toUpperCase() + symptom.slice(1)}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No symptoms reported</p>
          )}

          <Separator />

          <div>
            <p className="text-sm text-muted-foreground">Pain Level</p>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-primary">
                {symptoms?.pain_level ?? 0}
              </p>
              <span className="text-sm text-muted-foreground">/ 10</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medical History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Pill className="h-5 w-5" />
            Medical History
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm text-muted-foreground">Antibiotics Since Surgery</p>
            <Badge variant={antibiotics_taken ? 'default' : 'outline'}>
              {antibiotics_taken ? 'Yes' : 'No'}
            </Badge>
          </div>

          <Separator />

          <div>
            <p className="text-sm text-muted-foreground">Chronic Conditions</p>
            {chronic_conditions && chronic_conditions.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {chronic_conditions.map((condition) => (
                  <Badge key={condition} variant="secondary">
                    {condition}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm">None reported</p>
            )}
          </div>

          {notes && (
            <>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground">Additional Notes</p>
                <p className="mt-1 text-sm">{notes}</p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Photos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ImageIcon className="h-5 w-5" />
            Wound Photos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {images && images.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {images.map((image, index) => {
                const imageUrl = URL.createObjectURL(image);
                return (
                  <div key={index} className="space-y-2">
                    <div className="aspect-square overflow-hidden rounded-lg border">
                      <img
                        src={imageUrl}
                        alt={`Wound photo ${index + 1}`}
                        className="h-full w-full object-cover"
                        onLoad={() => URL.revokeObjectURL(imageUrl)}
                      />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <ImageIcon className="h-3 w-3" />
                      <span className="truncate">{image.name}</span>
                      <span className="ml-auto shrink-0">
                        {formatFileSize(image.size)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No photos uploaded</p>
          )}
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <Card className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-500" />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-amber-900 dark:text-amber-100">
                Important Medical Disclaimer
              </p>
              <p className="text-amber-800 dark:text-amber-200">
                This assessment is for informational purposes only and does not replace professional medical advice.
                If you experience severe symptoms, seek immediate medical attention.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
