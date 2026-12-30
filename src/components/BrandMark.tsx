import { cn } from '@/lib/utils';

interface BrandMarkProps {
  className?: string;
  strokeColor?: string;
  accentColor?: string;
}

export function BrandMark({
  className,
  strokeColor = 'currentColor',
  accentColor = '#C4A46B',
}: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-9 w-9 shrink-0', className)}
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="21"
        stroke={strokeColor}
        strokeWidth="1.25"
        strokeOpacity="0.65"
      />
      <path
        d="M24 8C16.5 14.5 13 21.5 13 27.5C13 34 18 39 24 39C30 39 35 34 35 27.5C35 21.5 31.5 14.5 24 8Z"
        stroke={accentColor}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M24 14V39"
        stroke={strokeColor}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <path
        d="M17.5 23.5C19.8 25.2 21.8 26.8 24 28.5C26.2 26.8 28.2 25.2 30.5 23.5"
        stroke={accentColor}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M16.5 30C19 31.8 21.4 33.4 24 35C26.6 33.4 29 31.8 31.5 30"
        stroke={strokeColor}
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}
