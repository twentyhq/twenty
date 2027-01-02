import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  IconBrandTypescript,
  IconFilter,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
} from 'twenty-ui/icon';

import { getSelectedRecordsCountLabel } from '@/command-menu-item/utils/getSelectedRecordsCountLabel';
import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { type CoreObjectCommands } from '@/object-core/commands/types/CoreObjectCommands';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID } from '@/object-core/logic-functions/constants/CoreLogicFunctionDeleteDialogId';
import { useCoreLogicFunctionPermissions } from '@/object-core/logic-functions/hooks/useCoreLogicFunctionPermissions';
import { useCreateCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCreateCoreLogicFunction';
import { useCurrentCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCurrentCoreLogicFunction';
import { useDeleteSelectedCoreLogicFunctions } from '@/object-core/logic-functions/hooks/useDeleteSelectedCoreLogicFunctions';
import { useIsCoreLogicFunctionsIndexPage } from '@/object-core/logic-functions/hooks/useIsCoreLogicFunctionsIndexPage';
import { useOpenCoreLogicFunctionTestSidePanel } from '@/object-core/logic-functions/hooks/useOpenCoreLogicFunctionTestSidePanel';
import { getDeleteCoreLogicFunctionsConfirmationContent } from '@/object-core/logic-functions/utils/getDeleteCoreLogicFunctionsConfirmationContent';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { type SidePanelGroupContext } from '@/side-panel/types/SidePanelGroupContext';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCoreLogicFunctionsCommands = (): CoreObjectCommands => {
  const { t } = useLingui();
  const { openDialog } = useDialog();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const canRead = useHasPermissionFlag(PermissionFlagType.LOGIC_FUNCTION_READ);
  const canDeleteSelection = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_DELETE,
  );

  const isOnIndexPage = useIsCoreLogicFunctionsIndexPage();
  const isIndexPage = isOnIndexPage && canRead;
  const matchedLogicFunction = useCurrentCoreLogicFunction();
  const currentLogicFunction = canRead ? matchedLogicFunction : undefined;
  const { deleteSelectedCoreLogicFunctions, selectedCoreLogicFunctionIds } =
    useDeleteSelectedCoreLogicFunctions();
  const selectedLogicFunctionIds = isOnIndexPage
    ? selectedCoreLogicFunctionIds
    : [];
  const hasSelection = isNonEmptyArray(selectedLogicFunctionIds);

  const targetLogicFunctionId =
    currentLogicFunction?.id ??
    (selectedLogicFunctionIds.length === 1
      ? selectedLogicFunctionIds[0]
      : undefined);
  const { logicFunction: targetLogicFunction } = useGetOneLogicFunction({
    id: targetLogicFunctionId ?? '',
    skip: !isDefined(targetLogicFunctionId),
  });
  const { canTest } = useCoreLogicFunctionPermissions(targetLogicFunction);
  const { canDelete: canDeleteCurrent } =
    useCoreLogicFunctionPermissions(currentLogicFunction);

  const { createCoreLogicFunction, canCreateCoreLogicFunction } =
    useCreateCoreLogicFunction();
  const { openCoreLogicFunctionTestSidePanel } =
    useOpenCoreLogicFunctionTestSidePanel();
  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.LogicFunctionCoreFilters,
  );

  const icon = <IconBrandTypescript size={16} />;

  const getSelectionSectionContext = (): SidePanelGroupContext | undefined => {
    if (isDefined(currentLogicFunction)) {
      return { icon, label: currentLogicFunction.name };
    }

    return hasSelection
      ? {
          label: getSelectedRecordsCountLabel({
            objectMetadataItem: {
              labelSingular: t`Function`,
              labelPlural: t`Functions`,
            },
            numberOfSelectedRecords: selectedLogicFunctionIds.length,
          }),
        }
      : undefined;
  };

  return {
    objectCommands: [
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_CREATE,
        label: t`Create Function`,
        Icon: IconPlus,
        isAvailable: isIndexPage && !hasSelection && canCreateCoreLogicFunction,
        onClick: () => {
          closeSidePanelMenu();
          void createCoreLogicFunction();
        },
      },
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_FILTERS,
        label: t`Filter functions`,
        Icon: IconFilter,
        isAvailable: isIndexPage,
        onClick: openCoreObjectFiltersSidePanel,
      },
    ],
    selectionCommands: [
      ...(isDefined(targetLogicFunctionId)
        ? [
            {
              type: 'action' as const,
              id: CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_TEST,
              label: t`Test Function`,
              Icon: IconPlayerPlay,
              isAvailable: canTest,
              onClick: () =>
                openCoreLogicFunctionTestSidePanel(targetLogicFunctionId),
            },
          ]
        : []),
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_DELETE_CURRENT,
        label: t`Delete Function`,
        Icon: IconTrash,
        isAvailable: canDeleteCurrent,
        onClick: () => {
          closeSidePanelMenu();
          openDialog(CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID);
        },
      },
      {
        type: 'confirmation',
        id: CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_DELETE,
        label:
          selectedLogicFunctionIds.length === 1
            ? t`Delete Function`
            : t`Delete Functions`,
        Icon: IconTrash,
        isAvailable: hasSelection && canDeleteSelection,
        confirmation: {
          ...getDeleteCoreLogicFunctionsConfirmationContent(
            selectedLogicFunctionIds.length,
          ),
          onConfirm: deleteSelectedCoreLogicFunctions,
        },
      },
    ],
    objectSectionContext: isIndexPage
      ? { icon, label: t`Functions` }
      : undefined,
    selectionSectionContext: getSelectionSectionContext(),
  };
};
