import { useConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/hooks/useConditionalAvailabilityCurrentUserContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { buildWidgetVisibilityContext } from '@/page-layout/utils/buildWidgetVisibilityContext';
import { useIsInNarrowSplitViewPane } from '@/pane-page/hooks/useIsInNarrowSplitViewPane';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

export const useWidgetVisibilityContext = (): WidgetVisibilityContext => {
  const isMobile = useIsMobile();
  const { targetRecordIdentifier } = useLayoutRenderingContext();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const isInNarrowPane = useIsInNarrowSplitViewPane();
  const currentUserContext = useConditionalAvailabilityCurrentUserContext();

  const recordStore = useAtomFamilyStateValue(
    recordStoreFamilyState,
    targetRecordIdentifier?.id ?? '',
  );

  return useMemo(
    () =>
      buildWidgetVisibilityContext({
        currentUserContext,
        isMobile,
        isInSidePanel,
        isInNarrowPane,
        targetRecord: isDefined(recordStore) ? recordStore : undefined,
      }),
    [currentUserContext, isMobile, isInSidePanel, isInNarrowPane, recordStore],
  );
};
