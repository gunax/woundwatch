/**
 * Step 4: Wound Photos
 * Image capture and validation
 */

'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageCapture } from '@/components/assessment/image-capture';

export interface Step4Data {
  images: File[];
}

interface Step4Props {
  defaultValues?: Partial<Step4Data>;
  onValid: (data: Step4Data) => void;
  onInvalid: () => void;
}

export function Step4Photos({ defaultValues, onValid, onInvalid }: Step4Props) {
  const [images, setImages] = useState<File[]>(defaultValues?.images || []);
  const prevIsValidRef = useRef<boolean | null>(null);

  useEffect(() => {
    // Validate: must have 1-3 images
    const isValid = images.length >= 1 && images.length <= 3;

    // Only call callbacks if validation state changed
    if (prevIsValidRef.current !== isValid) {
      prevIsValidRef.current = isValid;
      if (isValid) {
        onValid({ images });
      } else {
        onInvalid();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images.length]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wound Photos</CardTitle>
        <CardDescription>
          Take clear photos of your surgical wound
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ImageCapture
          images={images}
          onChange={setImages}
          maxImages={3}
          maxSizeMB={10}
        />
      </CardContent>
    </Card>
  );
}
