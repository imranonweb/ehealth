import { cva } from 'class-variance-authority';
import { cn } from '../../../lib/cn';

const badgeVariants = cva('shadcn-badge', {
  variants: {
    variant: {
      default: 'shadcn-badge-default',
      emerald: 'shadcn-badge-emerald',
      coral: 'shadcn-badge-coral',
      amber: 'shadcn-badge-amber',
      sky: 'shadcn-badge-sky',
      outline: 'shadcn-badge-outline',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
