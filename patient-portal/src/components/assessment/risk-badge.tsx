/**
 * Risk level badge with color coding
 */

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';

interface RiskBadgeProps {
  level: RiskLevel;
  className?: string;
}

const RISK_COLORS: Record<RiskLevel, { bg: string; text: string; border: string }> = {
  low: {
    bg: 'bg-green-100 dark:bg-green-950',
    text: 'text-green-800 dark:text-green-200',
    border: 'border-green-300 dark:border-green-800',
  },
  moderate: {
    bg: 'bg-yellow-100 dark:bg-yellow-950',
    text: 'text-yellow-800 dark:text-yellow-200',
    border: 'border-yellow-300 dark:border-yellow-800',
  },
  high: {
    bg: 'bg-orange-100 dark:bg-orange-950',
    text: 'text-orange-800 dark:text-orange-200',
    border: 'border-orange-300 dark:border-orange-800',
  },
  critical: {
    bg: 'bg-red-100 dark:bg-red-950',
    text: 'text-red-800 dark:text-red-200',
    border: 'border-red-300 dark:border-red-800',
  },
};

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const colors = RISK_COLORS[level];

  return (
    <Badge
      variant="outline"
      className={cn(
        'border-2 px-3 py-1 text-sm font-semibold uppercase',
        colors.bg,
        colors.text,
        colors.border,
        className
      )}
    >
      {level} Risk
    </Badge>
  );
}
