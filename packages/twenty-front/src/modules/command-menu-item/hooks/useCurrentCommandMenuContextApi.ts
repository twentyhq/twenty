import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { channelInboxViewThreadScopeComponentSelector } from '@/inbox/states/selectors/channelInboxViewThreadScopeComponentSelector';
import { inboxThreadStatusByThreadIdFamilySelector } from '@/inbox/states/selectors/inboxThreadStatusByThreadIdFamilySelector';
import { currentUserState } from '@/auth/states/currentUserState';
import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { commandMenuTargetObjectPermissionsSelector } from '@/command-menu-item/states/commandMenuTargetObjectPermissionsSelector';
import { useConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/hooks/useConditionalAvailabilityCurrentUserContext';
import { getCommandMenuContextApiObjectPermissions } from '@/command-menu-item/utils/getCommandMenuContextApiObjectPermissions';
import { contextStoreCurrentNativePageKeyComponentState } from '@/context-store/states/contextStoreCurrentNativePageKeyComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getImageIdentifierFieldMetadataItem';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { hasAnySoftDeleteFilterOnViewComponentSelector } from '@/object-record/record-filter/states/hasAnySoftDeleteFilterOnView';
import { recordPermissionsByRecordIdFamilySelector } from '@/object-record/record-sharing/states/recordPermissionsByRecordIdFamilySelector';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { recordStoreRecordsSelector } from '@/object-record/record-store/states/selectors/recordStoreRecordsSelector';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { useSplitViewPane } from '@/pane-page/hooks/useSplitViewPane';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isNonEmptyArray } from '@sniptt/guards';
import { useAtomValue } from 'jotai';
import {
  ContextStorePageType,
  DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS,
  StandardObjectNameSingular,
  type CommandMenuContextApi,
} from 'twenty-shared/types';
import { isDefined, resolveObjectMetadataLabel } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useCurrentCommandMenuContextApi = (
  sourcePanePosition?: PanePosition,
): CommandMenuContextApi => {
  const workspaceSurface = useWorkspaceSurface();
  const isInSidePanel = workspaceSurface.type === 'side-panel';
  const { isInSplitView, panePosition } = useSplitViewPane(sourcePanePosition);
  const contextStoreInstanceId = useContextStoreInstanceId();

  const contextStoreCurrentObjectMetadataItemId = useAtomComponentStateValue(
    contextStoreCurrentObjectMetadataItemIdComponentState,
  );

  const contextStoreCurrentNativePageKey = useAtomComponentStateValue(
    contextStoreCurrentNativePageKeyComponentState,
  );

  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
  );

  const contextStoreNumberOfSelectedRecords = useAtomComponentStateValue(
    contextStoreNumberOfSelectedRecordsComponentState,
  );

  const { objectMetadataItems } = useObjectMetadataItems();

  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.id === contextStoreCurrentObjectMetadataItemId,
  );

  const { navigationMenuItems } = useNavigationMenuItemsData();

  const recordIds =
    contextStoreTargetedRecordsRule.mode === 'selection'
      ? contextStoreTargetedRecordsRule.selectedRecordIds
      : undefined;

  const favoriteRecordIds =
    !isNonEmptyArray(recordIds) || !isDefined(objectMetadataItem)
      ? []
      : recordIds.filter((recordId) =>
          navigationMenuItems?.some(
            (item) =>
              item.targetRecordId === recordId &&
              item.targetObjectMetadataId === objectMetadataItem.id,
          ),
        );

  const storedSelectedRecords = useAtomFamilySelectorValue(
    recordStoreRecordsSelector,
    { recordIds: recordIds ?? [] },
  );

  const recordPermissionsByRecordId = useAtomFamilySelectorValue(
    recordPermissionsByRecordIdFamilySelector,
    {
      objectMetadataId: objectMetadataItem?.id ?? '',
      recordIds: recordIds ?? [],
    },
  );

  // A chat's read and done state belongs to the member, not to the record,
  // so the inbox commands read it from here. They stay hidden until the
  // member state loads rather than offering the wrong half of a pair
  const aiChatThreadParticipants = useAtomStateValue(
    aiChatThreadParticipantsState,
  );
  const inboxStatusThreadIds =
    objectMetadataItem?.nameSingular ===
      StandardObjectNameSingular.InboxThread &&
    aiChatThreadParticipants.isLoaded
      ? (recordIds ?? [])
      : [];
  const channelViewThreadScope = useAtomComponentSelectorValue(
    channelInboxViewThreadScopeComponentSelector,
  );
  const inboxThreadStatusByThreadId = useAtomFamilySelectorValue(
    inboxThreadStatusByThreadIdFamilySelector,
    { threadIds: inboxStatusThreadIds, channelViewThreadScope },
  );

  // Records shared below the role's access level carry their own permissions, which availability expressions read per record
  const selectedRecords = storedSelectedRecords.map((record): ObjectRecord => ({
    ...record,
    ...(isDefined(recordPermissionsByRecordId[record.id]) && {
      recordPermissions: recordPermissionsByRecordId[record.id],
    }),
    ...(isDefined(inboxThreadStatusByThreadId[record.id]) && {
      inboxStatus: inboxThreadStatusByThreadId[record.id],
    }),
  }));

  const currentPageLayoutId = useAtomStateValue(currentPageLayoutIdState);

  const dashboardPageLayoutIdForCommandMenu =
    selectedRecords[0]?.pageLayoutId ?? currentPageLayoutId ?? '';

  const currentObjectPermissions = useObjectPermissionsForObject(
    objectMetadataItem?.id ?? '',
  );
  const objectPermissions = isDefined(objectMetadataItem)
    ? getCommandMenuContextApiObjectPermissions({
        objectMetadataId: objectMetadataItem.id,
        objectRecordsPermissions: currentObjectPermissions,
      })
    : EMPTY_COMMAND_MENU_CONTEXT_API.objectPermissions;

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );

  const currentView = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: contextStoreCurrentViewId ?? '',
  });

  const recordIndexIdFromContextStore = useAtomComponentSelectorValue(
    recordIndexIdFromContextStoreComponentSelector,
    contextStoreInstanceId,
  );
  const recordIndexId =
    isInSidePanel &&
    (workspaceSurface.ownsRouteLocation ||
      contextStoreInstanceId !== MAIN_CONTEXT_STORE_INSTANCE_ID)
      ? `${recordIndexIdFromContextStore}-${workspaceSurface.instanceId}`
      : recordIndexIdFromContextStore;

  const hasAnySoftDeleteFilterOnView = useAtomComponentSelectorValue(
    hasAnySoftDeleteFilterOnViewComponentSelector,
    recordIndexId,
  );

  const contextStoreCurrentPageType = useAtomComponentStateValue(
    contextStoreCurrentPageTypeComponentState,
  );

  const isDashboardInEditMode = useAtomValue(
    isDashboardInEditModeComponentState.atomFamily({
      instanceId: dashboardPageLayoutIdForCommandMenu,
    }),
  );

  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const pageType = isDefined(contextStoreCurrentPageType)
    ? contextStoreCurrentPageType
    : ContextStorePageType.Index;

  const isSelectAll = contextStoreTargetedRecordsRule.mode === 'exclusion';

  const currentUserContext = useConditionalAvailabilityCurrentUserContext();

  const isCommandMenuItemConditionalAvailabilityEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED,
  );

  const hasCurrentRecord = isCommandMenuItemConditionalAvailabilityEnabled
    ? !isSelectAll && selectedRecords.length === 1
    : pageType === ContextStorePageType.Record;

  const isMobile = useIsMobile();

  const currentUser = useAtomStateValue(currentUserState);
  const canImpersonate = currentUser?.canImpersonate === true;
  const canAccessFullAdminPanel = currentUser?.canAccessFullAdminPanel === true;

  const { targetObjectReadPermissions, targetObjectWritePermissions } =
    useAtomStateValue(commandMenuTargetObjectPermissionsSelector);

  const objectMetadataLabel = isDefined(objectMetadataItem)
    ? resolveObjectMetadataLabel({
        objectMetadataItem: objectMetadataItem,
        numberOfSelectedRecords: contextStoreNumberOfSelectedRecords,
      })
    : '';

  return {
    pageType,
    isInSidePanel,
    isInSplitView,
    panePosition,
    isDashboardPageLayoutInEditMode: isDashboardInEditMode,
    isLayoutCustomizationModeEnabled,
    favoriteRecordIds,
    isSelectAll,
    hasAnySoftDeleteFilterOnView,
    numberOfSelectedRecords: contextStoreNumberOfSelectedRecords,
    objectPermissions,
    selectedRecords,
    currentRecord: hasCurrentRecord ? (selectedRecords[0] ?? null) : null,
    ...currentUserContext,
    device: isMobile ? 'MOBILE' : 'DESKTOP',
    targetObjectReadPermissions,
    targetObjectWritePermissions,
    canImpersonate,
    canAccessFullAdminPanel,
    objectMetadataItem: isDefined(objectMetadataItem)
      ? {
          ...objectMetadataItem,
          imageIdentifierFieldMetadataItem:
            getImageIdentifierFieldMetadataItem(objectMetadataItem),
        }
      : {},
    objectMetadataLabel,
    nativePageKey: contextStoreCurrentNativePageKey,
    coreObjectName:
      contextStoreCurrentNativePageKey ===
      DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.nativePageKey
        ? DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.coreObjectName
        : null,
    // Record pages keep the object's last visited view in the context store
    currentView:
      pageType === ContextStorePageType.Index && isDefined(currentView)
        ? {
            id: currentView.id,
            universalIdentifier: currentView.universalIdentifier ?? null,
          }
        : null,
  };
};
