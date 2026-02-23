/**
 * Step 3: Review & Submit
 * Display all collected data for review before submission
 */

'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { daysBetween, formatFileSize } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, Calendar, MapPin, Stethoscope, Image as ImageIcon } from 'lucide-react';
import type { FormData } from '@/lib/schemas/assessment.schema';

interface Step5Props {
  formData: Partial<FormData> & { assessmentId?: string };
}

export function Step5Review({ formData }: Step5Props) {
  const { surgery_type, surgery_date, wound_location, images } = formData;

  const daysPostSurgery = surgery_date ? daysBetween(surgery_date) : 0;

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
