import { useGlobalRecordCreationCommandMenuItems } from '@/command-menu-item/hooks/useGlobalRecordCreationCommandMenuItems';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import {
  CommandMenuContext,
  type CommandMenuContextType,
} from '@/command-menu-item/contexts/CommandMenuContext';
import { commandMenuItemsDraftState } from '@/command-menu-item/edit/states/commandMenuItemsDraftState';
import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { doesCommandMenuItemMatchNativePageKey } from '@/command-menu-item/utils/doesCommandMenuItemMatchNativePageKey';
import { doesCommandMenuItemMatchObjectMetadataId } from '@/command-menu-item/utils/doesCommandMenuItemMatchObjectMetadataId';
import { doesCommandMenuItemMatchPageLayoutId } from '@/command-menu-item/utils/doesCommandMenuItemMatchPageLayoutId';
import { canChangeRecordAvatar } from '@/command-menu-item/utils/canChangeRecordAvatar';
import { evaluateCommandMenuItemRule } from '@/command-menu-item/utils/evaluateCommandMenuItemRule';
import { resolveCommandMenuItemPinning } from '@/command-menu-item/utils/resolveCommandMenuItemPinning';
import { doesCommandMenuItemMatchObjectContext } from '@/command-menu-item/utils/doesCommandMenuItemMatchObjectContext';
import { doesCommandMenuItemMatchPageType } from '@/command-menu-item/utils/doesCommandMenuItemMatchPageType';
import { doesCommandMenuItemMatchSelectionState } from '@/command-menu-item/utils/doesCommandMenuItemMatchSelectionState';
import { getCommandMenuContextApiForContainerType } from '@/command-menu-item/utils/getCommandMenuContextApiForContainerType';
import { mergeGlobalRecordCreationCommandMenuItems } from '@/command-menu-item/utils/mergeGlobalRecordCreationCommandMenuItems';
import { useIsLayoutCustomizationAllowedOnCurrentPage } from '@/layout-customization/hooks/useIsLayoutCustomizationAllowedOnCurrentPage';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import {
  currentPageLayoutIdState,
  PageLayoutIdContext,
} from '@/page-layout/states/currentPageLayoutIdState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { buildValidationRuleFieldDescriptors } from '@/validation-rules/utils/buildValidationRuleFieldDescriptors';
import { useContext, useMemo } from 'react';
import { isString } from '@sniptt/guards';
import {
  ContextStorePageType,
  StandardObjectNameSingular,
  type CommandMenuContextApi,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { EngineComponentKey } from '~/generated-metadata/graphql';

const INBOX_HEADER_UNPINNED_COMMANDS = new Set<EngineComponentKey>([
  EngineComponentKey.ADD_TO_FAVORITES,
  EngineComponentKey.REMOVE_FROM_FAVORITES,
]);

const WORKSPACE_DEFINITION_COMMANDS = new Set<EngineComponentKey>([
  EngineComponentKey.ADD_TO_FAVORITES,
  EngineComponentKey.REMOVE_FROM_FAVORITES,
  EngineComponentKey.EDIT_RECORD_PAGE_LAYOUT,
  EngineComponentKey.EXPORT_RECORDS,
  EngineComponentKey.EXPORT_VIEW,
  EngineComponentKey.IMPORT_RECORDS,
  EngineComponentKey.SEE_DELETED_RECORDS,
  EngineComponentKey.CREATE_NEW_VIEW,
  EngineComponentKey.HIDE_DELETED_RECORDS,
  EngineComponentKey.UPDATE_MULTIPLE_RECORDS,
  EngineComponentKey.NAVIGATE_TO_NEXT_RECORD,
  EngineComponentKey.NAVIGATE_TO_PREVIOUS_RECORD,
]);

type CommandMenuContextProviderContentProps = {
  displayType: CommandMenuContextType['displayType'];
  containerType: CommandMenuContextType['containerType'];
  children: React.ReactNode;
  commandMenuContextApi: CommandMenuContextApi;
  isInPreviewMode: boolean;
};

export const CommandMenuContextProviderContent = ({
  displayType,
  containerType,
  children,
  commandMenuContextApi,
  isInPreviewMode,
}: CommandMenuContextProviderContentProps) => {
  const isCoreWorkflow = commandMenuContextApi.nativePageKey === 'workflows';
  const isCoreWorkflowIndex =
    isCoreWorkflow &&
    commandMenuContextApi.pageType === ContextStorePageType.Index;
  const commandMenuItems = useAtomStateValue(commandMenuItemsSelector);
  const {
    hasGlobalRecordCreationCommandTemplate,
    globalRecordCreationCommandMenuItems,
  } = useGlobalRecordCreationCommandMenuItems(commandMenuItems);
  const shouldDisplayGlobalRecordCreationCommands =
    containerType === CommandMenuItemContainerType.CommandMenuList &&
    hasGlobalRecordCreationCommandTemplate;
  const isLayoutCustomizationAllowedOnCurrentPage =
    useIsLayoutCustomizationAllowedOnCurrentPage();
  const commandMenuItemsDraft = useAtomStateValue(commandMenuItemsDraftState);
  const { objectMetadataItems } = useObjectMetadataItems();
  const objectPermissionsByObjectMetadataId = useAtomStateValue(
    objectPermissionsByObjectMetadataIdSelector,
  );
  const currentPageLayoutId = useAtomStateValue(currentPageLayoutIdState);
  const pageLayoutIdFromContext = useContext(PageLayoutIdContext);
  const effectivePageLayoutId =
    pageLayoutIdFromContext === undefined
      ? currentPageLayoutId
      : pageLayoutIdFromContext;

  const commandMenuContextApiForAvailability = useMemo(
    () =>
      getCommandMenuContextApiForContainerType({
        commandMenuContextApi,
        containerType,
      }),
    [commandMenuContextApi, containerType],
  );

  const currentObjectMetadataItemId =
    commandMenuContextApi.objectMetadataItem.id;

  const currentObjectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.id === currentObjectMetadataItemId,
  );

  const canChangeCurrentRecordAvatar = canChangeRecordAvatar({
    objectMetadataItem: currentObjectMetadataItem,
    objectPermissionsByObjectMetadataId,
    isLayoutCustomizationModeEnabled:
      commandMenuContextApi.isLayoutCustomizationModeEnabled,
  });

  const currentObjectFields = useMemo(() => {
    return isDefined(currentObjectMetadataItem)
      ? buildValidationRuleFieldDescriptors({
          objectMetadataItem: currentObjectMetadataItem,
          objectMetadataItems,
        })
      : [];
  }, [objectMetadataItems, currentObjectMetadataItem]);

  const filteredCommandMenuItems = useMemo(() => {
    const hasSelectedRecords =
      commandMenuContextApi.numberOfSelectedRecords > 0;
    const commandMenuItemsToDisplay = isInPreviewMode
      ? (commandMenuItemsDraft ?? commandMenuItems)
      : commandMenuItems;

    const isInboxHeader =
      containerType === CommandMenuItemContainerType.ShowPageHeader &&
      commandMenuContextApi.objectMetadataItem.nameSingular ===
        StandardObjectNameSingular.InboxThread &&
      (commandMenuContextApi.featureFlags.IS_AI_CHAT_INBOX_ENABLED ?? false);

    const contextCommandMenuItems = commandMenuItemsToDisplay
      .filter(
        (item) =>
          !isCoreWorkflowIndex ||
          item.engineComponentKey !== EngineComponentKey.DELETE_RECORDS,
      )
      .filter(
        (item) =>
          !isCoreWorkflow ||
          !WORKSPACE_DEFINITION_COMMANDS.has(item.engineComponentKey),
      )
      .filter(
        (item) =>
          item.engineComponentKey !==
            EngineComponentKey.EDIT_RECORD_PAGE_LAYOUT ||
          isLayoutCustomizationAllowedOnCurrentPage,
      )
      .filter(
        (item) =>
          item.engineComponentKey !== EngineComponentKey.CHANGE_RECORD_AVATAR ||
          canChangeCurrentRecordAvatar,
      )
      .filter(
        doesCommandMenuItemMatchObjectMetadataId(currentObjectMetadataItemId),
      )
      .filter(
        doesCommandMenuItemMatchObjectContext(currentObjectMetadataItemId),
      )
      .filter(
        doesCommandMenuItemMatchNativePageKey(
          commandMenuContextApi.nativePageKey,
        ),
      )
      .filter(doesCommandMenuItemMatchPageType(commandMenuContextApi.pageType))
      .filter(doesCommandMenuItemMatchSelectionState(hasSelectedRecords))
      .filter(doesCommandMenuItemMatchPageLayoutId(effectivePageLayoutId))
      .filter((item) =>
        evaluateCommandMenuItemRule({
          conditionalRule: item.conditionalAvailability,
          conditionalExpression: item.conditionalAvailabilityExpression,
          commandMenuContextApi: commandMenuContextApiForAvailability,
          fields: currentObjectFields,
        }),
      )
      .map((item) =>
        resolveCommandMenuItemPinning(
          {
            ...item,
            isPinned:
              item.isPinned &&
              !(
                isInboxHeader &&
                INBOX_HEADER_UNPINNED_COMMANDS.has(item.engineComponentKey)
              ),
          },
          commandMenuContextApiForAvailability,
        ),
      );

    return mergeGlobalRecordCreationCommandMenuItems({
      commandMenuItems: contextCommandMenuItems,
      contextObjectMetadataId: isString(currentObjectMetadataItemId)
        ? currentObjectMetadataItemId
        : undefined,
      globalRecordCreationCommandMenuItems,
      shouldDisplayGlobalRecordCreationCommands,
    });
  }, [
    containerType,
    commandMenuContextApi,
    commandMenuContextApiForAvailability,
    globalRecordCreationCommandMenuItems,
    shouldDisplayGlobalRecordCreationCommands,
    isCoreWorkflow,
    commandMenuItems,
    commandMenuItemsDraft,
    effectivePageLayoutId,
    isInPreviewMode,
    isLayoutCustomizationAllowedOnCurrentPage,
    isCoreWorkflowIndex,
    canChangeCurrentRecordAvatar,
    currentObjectMetadataItemId,
    currentObjectFields,
  ]);

  return (
    <CommandMenuContext.Provider
      value={{
        displayType,
        containerType,
        commandMenuItems: filteredCommandMenuItems,
        commandMenuContextApi,
        isInPreviewMode,
      }}
    >
      {children}
    </CommandMenuContext.Provider>
  );
};
