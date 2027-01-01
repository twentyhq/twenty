import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';
import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { isDefined } from 'twenty-shared/utils';

type BuildWidgetVisibilityContextParams = {
  isMobile: boolean;
  isInSidePanel: boolean;
  isInNarrowPane: boolean;
  targetRecord?: Record<string, unknown>;
  currentUserContext: ConditionalAvailabilityCurrentUserContext;
};

export const buildWidgetVisibilityContext = ({
  isMobile,
  isInSidePanel,
  isInNarrowPane,
  targetRecord,
  currentUserContext,
}: BuildWidgetVisibilityContextParams): WidgetVisibilityContext => {
  return {
    device: isMobile || isInSidePanel || isInNarrowPane ? 'MOBILE' : 'DESKTOP',
    currentRecord: targetRecord,
    // Plural to share the command menu grammar; empty when absent so record-gated widgets stay hidden until load.
    selectedRecords: isDefined(targetRecord) ? [targetRecord] : [],
    ...currentUserContext,
  };
};
