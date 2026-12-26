'use client';

import {
  CheckCircle2,
  Code2,
  Compass,
  Layers,
  PenTool,
  Rocket,
  Search,
  Sparkles,
} from 'lucide-react';
import type { ProcessIconKey } from '../lib/schema';

export function ProcessIcon({
  icon,
  className = 'w-4 h-4',
}: {
  icon: ProcessIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'pen-tool':
      return <PenTool className={className} />;
    case 'check-circle':
      return <CheckCircle2 className={className} />;
    default:
      return <Compass className={className} />;
  }
}

export function FourPointStar({
  className = 'w-3.5 h-3.5',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z" />
    </svg>
  );
}
