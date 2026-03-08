import { cn } from '@/lib/utils';

interface ScoreChipProps {
  score: number;
  max: number;
  label?: string;
  size?: 'sm' | 'default';
}

export function ScoreChip({ score, max, label, size = 'default' }: ScoreChipProps) {
  const percent = max > 0 ? score / max : 0;
  const colorClass =
    percent >= 0.7 ? 'bg-green-100 text-green-800' :
    percent >= 0.4 ? 'bg-amber-100 text-amber-800' :
    'bg-red-100 text-red-800';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full font-medium',
        colorClass,
        size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-xs'
      )}
      title={label}
    >
      {score}/{max}
    </span>
  );
}
