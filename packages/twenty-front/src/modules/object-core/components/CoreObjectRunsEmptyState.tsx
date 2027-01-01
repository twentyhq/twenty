import { type ReactNode } from 'react';

import { AnimatedPlaceholder } from '@/ui/feedback/empty-state/components/AnimatedPlaceholder/AnimatedPlaceholder';
import { EmptyState } from '@/ui/feedback/empty-state/components/EmptyState';

type CoreObjectRunsEmptyStateProps = {
  placeholderType: 'errorIndex' | 'emptyTimeline';
  title: string;
  description: string;
  action?: ReactNode;
};

export const CoreObjectRunsEmptyState = ({
  placeholderType,
  title,
  description,
  action,
}: CoreObjectRunsEmptyStateProps) => (
  <EmptyState.Root>
    <AnimatedPlaceholder type={placeholderType} />
    <EmptyState.Content>
      <EmptyState.Title>{title}</EmptyState.Title>
      <EmptyState.Description>{description}</EmptyState.Description>
    </EmptyState.Content>
    {action}
  </EmptyState.Root>
);
