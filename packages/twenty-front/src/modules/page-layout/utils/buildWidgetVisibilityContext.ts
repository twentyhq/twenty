import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';
import { getConditionalAvailabilityDevice } from '@/conditional-availability/conditional-availability-user-context/utils/getConditionalAvailabilityDevice';
import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { isDefined } from 'twenty-shared/utils';

type BuildWidgetVisibilityContextParams = {
  isMobile: boolean;
  isInSidePanel: boolean;
  targetRecord?: Record<string, unknown>;
  currentUserContext: ConditionalAvailabilityCurrentUserContext;
};

export const buildWidgetVisibilityContext = ({
  isMobile,
  isInSidePanel,
  targetRecord,
  currentUserContext,
}: BuildWidgetVisibilityContextParams): WidgetVisibilityContext => {
  return {
    device: getConditionalAvailabilityDevice({ isMobile, isInSidePanel }),
    currentRecord: targetRecord,
    // Plural to share the command menu grammar; empty when absent so record-gated widgets stay hidden until load.
    selectedRecords: isDefined(targetRecord) ? [targetRecord] : [],
    ...currentUserContext,
  };
};
