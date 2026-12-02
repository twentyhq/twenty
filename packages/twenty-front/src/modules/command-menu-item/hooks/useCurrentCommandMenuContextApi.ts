import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useCommandMenuSelectedRecords } from '@/command-menu-item/hooks/useCommandMenuSelectedRecords';
import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { commandMenuTargetObjectPermissionsSelector } from '@/command-menu-item/states/commandMenuTargetObjectPermissionsSelector';
import { getCommandMenuContextApiObjectPermissions } from '@/command-menu-item/utils/getCommandMenuContextApiObjectPermissions';
import { contextStoreCurrentCoreObjectNameComponentState } from '@/context-store/states/contextStoreCurrentCoreObjectNameComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { hasAnySoftDeleteFilterOnViewComponentSelector } from '@/object-record/record-filter/states/hasAnySoftDeleteFilterOnView';
import { getRecordIndexIdForWorkspaceSurface } from '@/object-record/record-index/utils/getRecordIndexIdForWorkspaceSurface';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { getWorkspaceFeatureFlagsMap } from '@/workspace/utils/getWorkspaceFeatureFlagsMap';
import { isDashboardInEditModeFamilySelector } from '@/page-layout/states/selectors/isDashboardInEditModeFamilySelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  ContextStorePageType,
  type CommandMenuContextApi,
} from 'twenty-shared/types';
import { isDefined, resolveObjectMetadataLabel } from 'twenty-shared/utils';

export const useCurrentCommandMenuContextApi = (): CommandMenuContextApi => {
  const workspaceSurface = useWorkspaceSurface();
  const isInSidePanel = workspaceSurface.type === 'side-panel';
  const contextStoreInstanceId = useContextStoreInstanceId();

  const contextStoreCurrentObjectMetadataItemId = useAtomComponentStateValue(
    contextStoreCurrentObjectMetadataItemIdComponentState,
  );

  const contextStoreCurrentCoreObjectName = useAtomComponentStateValue(
    contextStoreCurrentCoreObjectNameComponentState,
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
      : [];

  const favoriteRecordIds = isDefined(objectMetadataItem)
    ? recordIds.filter((recordId) =>
        navigationMenuItems?.some(
          (item) =>
            item.targetRecordId === recordId &&
            item.targetObjectMetadataId === objectMetadataItem.id,
        ),
      )
    : [];

  const selectedRecords = useCommandMenuSelectedRecords({
    recordIds,
    objectMetadataItem,
  });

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

  const recordIndexId = getRecordIndexIdForWorkspaceSurface({
    objectNamePlural: objectMetadataItem?.namePlural ?? '',
    viewId: contextStoreCurrentViewId,
    workspaceSurface,
    contextStoreInstanceId,
  });

  const hasAnySoftDeleteFilterOnView = useAtomComponentSelectorValue(
    hasAnySoftDeleteFilterOnViewComponentSelector,
    recordIndexId,
  );

  const contextStoreCurrentPageType = useAtomComponentStateValue(
    contextStoreCurrentPageTypeComponentState,
  );

  const isDashboardInEditMode = useAtomFamilySelectorValue(
    isDashboardInEditModeFamilySelector,
    dashboardPageLayoutIdForCommandMenu,
  );

  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const pageType = isDefined(contextStoreCurrentPageType)
    ? contextStoreCurrentPageType
    : ContextStorePageType.Index;

  const isSelectAll = contextStoreTargetedRecordsRule.mode === 'exclusion';

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const featureFlags = getWorkspaceFeatureFlagsMap(
    currentWorkspace?.featureFlags,
  );

  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);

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
    isDashboardPageLayoutInEditMode: isDashboardInEditMode,
    isLayoutCustomizationModeEnabled,
    favoriteRecordIds,
    isSelectAll,
    hasAnySoftDeleteFilterOnView,
    numberOfSelectedRecords: contextStoreNumberOfSelectedRecords,
    objectPermissions,
    selectedRecords,
    featureFlags,
    permissionFlags: permissionFlagMap,
    targetObjectReadPermissions,
    targetObjectWritePermissions,
    canImpersonate,
    canAccessFullAdminPanel,
    objectMetadataItem: objectMetadataItem ?? {},
    objectMetadataLabel,
    coreObjectName: contextStoreCurrentCoreObjectName,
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
