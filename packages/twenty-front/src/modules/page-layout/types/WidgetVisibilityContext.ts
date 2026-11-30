import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';
import { type ConditionalEvaluationDevice } from 'twenty-shared/conditional-evaluation';

export type WidgetVisibilityContext =
  ConditionalAvailabilityCurrentUserContext & {
    device: ConditionalEvaluationDevice;
    currentRecord?: Record<string, unknown>;
    selectedRecords: Record<string, unknown>[];
  };
