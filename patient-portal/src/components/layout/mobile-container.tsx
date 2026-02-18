/**
 * Mobile-first responsive container
 * Provides consistent padding and max-width across all screens
 */

import { cn } from '@/lib/utils';

interface MobileContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function MobileContainer({ children, className }: MobileContainerProps) {
  return (
    <div className={cn('mx-auto w-full max-w-2xl px-4 py-6', className)}>
      {children}
    </div>
  );
}
