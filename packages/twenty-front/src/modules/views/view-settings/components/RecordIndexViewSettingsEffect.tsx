import { useStore } from 'jotai';
import { useEffect } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { v4 } from 'uuid';

import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { viewSettingsPageComponentState } from '@/views/view-settings/states/viewSettingsPageComponentState';
import { viewSettingsRequestState } from '@/views/view-settings/states/viewSettingsRequestState';

// Opens the settings once their view is on screen: switching view goes through the URL
export const RecordIndexViewSettingsEffect = () => {
  const store = useStore();
  const { getIcon } = useIcons();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const contextStoreInstanceId = useAvailableComponentInstanceIdOrThrow(
    ContextStoreComponentInstanceContext,
  );
  const { currentView } = useGetCurrentViewOnly();
  const { changeView } = useChangeView();
  const { startViewDraft } = useUpdateViewDraft();
  const { navigateSidePanel } = useNavigateSidePanel();
  const [viewSettingsRequest, setViewSettingsRequest] = useAtomState(
    viewSettingsRequestState,
  );

  useEffect(() => {
    if (
      !isDefined(viewSettingsRequest) ||
      !isDefined(currentView) ||
      viewSettingsRequest.viewId !== currentView.id
    ) {
      return;
    }

    setViewSettingsRequest(null);
    startViewDraft(currentView.id);

    const pageId = v4();

    store.set(
      viewSettingsPageComponentState.atomFamily({ instanceId: pageId }),
      {
        viewId: currentView.id,
        recordIndexId,
        contextStoreInstanceId,
        changeView,
      },
    );

    navigateSidePanel({
      page: SidePanelPages.ViewSettings,
      pageTitle: currentView.name,
      pageIcon: getIcon(currentView.icon),
      pageId,
      resetNavigationStack: true,
      focusTitleInput: viewSettingsRequest.shouldFocusName,
    });
  }, [
    changeView,
    contextStoreInstanceId,
    currentView,
    getIcon,
    navigateSidePanel,
    recordIndexId,
    setViewSettingsRequest,
    startViewDraft,
    store,
    viewSettingsRequest,
  ]);

  return null;
};
