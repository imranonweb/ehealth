import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../../lib/cn';

export function Accordion({ className, ...props }) {
  return (
    <AccordionPrimitive.Root
      className={cn('shadcn-accordion', className)}
      {...props}
    />
  );
}

export function AccordionItem({ className, ...props }) {
  return (
    <AccordionPrimitive.Item
      className={cn('shadcn-accordion-item', className)}
      {...props}
    />
  );
}

export function AccordionTrigger({ className, children, ...props }) {
  return (
    <AccordionPrimitive.Header className="shadcn-accordion-header">
      <AccordionPrimitive.Trigger
        className={cn('shadcn-accordion-trigger', className)}
        {...props}
      >
        <span>{children}</span>
        <ChevronDown size={18} className="shadcn-accordion-chevron" aria-hidden="true" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({ className, children, ...props }) {
  return (
    <AccordionPrimitive.Content
      className={cn('shadcn-accordion-content', className)}
      {...props}
    >
      <div className="shadcn-accordion-inner">{children}</div>
    </AccordionPrimitive.Content>
  );
}
