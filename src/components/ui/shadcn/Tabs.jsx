import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '../../../lib/cn';

export function Tabs({ className, ...props }) {
  return <TabsPrimitive.Root className={cn('shadcn-tabs', className)} {...props} />;
}

export function TabsList({ className, ...props }) {
  return <TabsPrimitive.List className={cn('shadcn-tabs-list', className)} {...props} />;
}

export function TabsTrigger({ className, ...props }) {
  return <TabsPrimitive.Trigger className={cn('shadcn-tabs-trigger', className)} {...props} />;
}

export function TabsContent({ className, ...props }) {
  return <TabsPrimitive.Content className={cn('shadcn-tabs-content', className)} {...props} />;
}
