/**
 * Camera and image capture component
 * Uses native camera access for mobile-first experience
 */

'use client';

import { useRef, useState } from 'react';
import { Camera, Upload, X, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn, formatFileSize, isImageFile } from '@/lib/utils';

interface ImageCaptureProps {
  images: File[];
  onChange: (images: File[]) => void;
  maxImages?: number;
  maxSizeMB?: number;
  error?: string;
}

export function ImageCapture({
  images,
  onChange,
  maxImages = 3,
  maxSizeMB = 10,
  error,
}: ImageCaptureProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [validationError, setValidationError] = useState<string>('');

  const validateAndAddFiles = (fileList: FileList | null) => {
    if (!fileList) return;

    setValidationError('');

    const newFiles = Array.from(fileList);

    // Validate file types
    const invalidFiles = newFiles.filter((file) => !isImageFile(file));
    if (invalidFiles.length > 0) {
      setValidationError('Only JPEG and PNG images are allowed');
      return;
    }

    // Validate file sizes
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    const oversizedFiles = newFiles.filter((file) => file.size > maxSizeBytes);
    if (oversizedFiles.length > 0) {
      setValidationError(
        `Images must be under ${maxSizeMB}MB (will be compressed automatically)`
      );
      return;
    }

    // Check total count
    const totalImages = images.length + newFiles.length;
    if (totalImages > maxImages) {
      setValidationError(`Maximum ${maxImages} images allowed`);
      return;
    }

    // Add new images
    onChange([...images, ...newFiles]);
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onChange(newImages);
    setValidationError('');
  };

  const canAddMore = images.length < maxImages;

  return (
    <div className="space-y-4">
      {/* Action buttons */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Camera button */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png"
          capture="environment" // Request rear camera on mobile
          onChange={(e) => validateAndAddFiles(e.target.files)}
          className="hidden"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => cameraInputRef.current?.click()}
          disabled={!canAddMore}
          className="h-auto py-4"
        >
          <Camera className="mr-2 h-5 w-5" />
          Take Photo
        </Button>

        {/* Gallery button */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          onChange={(e) => validateAndAddFiles(e.target.files)}
          className="hidden"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => galleryInputRef.current?.click()}
          disabled={!canAddMore}
          className="h-auto py-4"
        >
          <Upload className="mr-2 h-5 w-5" />
          Choose from Gallery
        </Button>
      </div>

      {/* Image previews */}
      {images.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {images.map((image, index) => {
            const imageUrl = URL.createObjectURL(image);
            return (
              <Card key={index} className="relative overflow-hidden">
                <div className="aspect-square">
                  <img
                    src={imageUrl}
                    alt={`Wound photo ${index + 1}`}
                    className="h-full w-full object-cover"
                    onLoad={() => URL.revokeObjectURL(imageUrl)}
                  />
                </div>

                {/* Remove button */}
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute right-2 top-2 h-8 w-8 rounded-full shadow-lg"
                  onClick={() => removeImage(index)}
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">Remove image {index + 1}</span>
                </Button>

                {/* Image info */}
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-2 text-xs text-white backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-3 w-3" />
                    <span className="truncate">{image.name}</span>
                    <span className="ml-auto shrink-0">
                      {formatFileSize(image.size)}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Image counter */}
      <div className="text-center text-sm text-muted-foreground">
        {images.length} of {maxImages} images selected
        {images.length === 0 && ' (1-3 required)'}
      </div>

      {/* Error messages */}
      {(validationError || error) && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {validationError || error}
        </div>
      )}

      {/* Instructions */}
      {images.length === 0 && (
        <Card className="border-dashed p-6">
          <div className="space-y-3 text-center text-sm text-muted-foreground">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Camera className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium text-foreground">
                Take photos of your surgical wound
              </p>
              <p className="mt-1">
                Capture 1-3 clear images from different angles in good lighting
              </p>
            </div>
            <ul className="space-y-1 text-left text-xs">
              <li>• Make sure the wound is clearly visible</li>
              <li>• Avoid shadows and blurry images</li>
              <li>• Include any redness, swelling, or discharge</li>
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
}
