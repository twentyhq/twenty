import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { IconBrandTypescript } from 'twenty-ui/icon';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { type CommandMenuItemSectionContext } from '@/command-menu-item/types/CommandMenuItemSectionContext';
import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionDeleteCurrentCommandId';
import { CORE_LOGIC_FUNCTION_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionTestCommandId';
import { CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsCreateCommandId';
import { isMatchingSidePanelSearch } from '@/object-core/commands/utils/isMatchingSidePanelSearch';
import { useCurrentCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCurrentCoreLogicFunction';
import { useIsCoreLogicFunctionsIndexPage } from '@/object-core/logic-functions/hooks/useIsCoreLogicFunctionsIndexPage';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCoreLogicFunctionsCommands = () => {
  const { t } = useLingui();
  const { isInPreviewMode } = useContext(CommandMenuContext);
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);
  const isIndexPage = useIsCoreLogicFunctionsIndexPage();
  const currentCoreLogicFunction = useCurrentCoreLogicFunction();
  const { logicFunction: currentLogicFunctionDetail } = useGetOneLogicFunction({
    id: currentCoreLogicFunction?.id ?? '',
    skip: !isDefined(currentCoreLogicFunction),
  });
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const canManageLogicFunctions = useHasPermissionFlag(
    PermissionFlagType.WORKFLOWS,
  );

  const createCommandLabel = t`Create Function`;
  const shouldDisplayCreateCommand =
    isIndexPage &&
    !isInPreviewMode &&
    canManageLogicFunctions &&
    isMatchingSidePanelSearch({ label: createCommandLabel, sidePanelSearch });

  const testCommandLabel = t`Test Function`;
  const shouldDisplayTestCommand =
    currentLogicFunctionDetail?.canRunOnDemand === true &&
    !isInPreviewMode &&
    canManageLogicFunctions &&
    isMatchingSidePanelSearch({ label: testCommandLabel, sidePanelSearch });

  const deleteCurrentCommandLabel = t`Delete Function`;
  const shouldDisplayDeleteCurrentCommand =
    isDefined(currentCoreLogicFunction) &&
    getIsMetadataItemCustom(currentCoreLogicFunction) &&
    !isInPreviewMode &&
    canManageLogicFunctions &&
    isMatchingSidePanelSearch({
      label: deleteCurrentCommandLabel,
      sidePanelSearch,
    });

  const icon = <IconBrandTypescript size={16} />;

  const objectSectionContext: CommandMenuItemSectionContext | undefined =
    isIndexPage ? { icon, label: t`Functions` } : undefined;

  const selectionSectionContext: CommandMenuItemSectionContext | undefined =
    isDefined(currentCoreLogicFunction)
      ? { icon, label: currentCoreLogicFunction.name }
      : undefined;

  return {
    currentCoreLogicFunction,
    createCommandLabel,
    shouldDisplayCreateCommand,
    testCommandLabel,
    shouldDisplayTestCommand,
    deleteCurrentCommandLabel,
    shouldDisplayDeleteCurrentCommand,
    coreLogicFunctionsObjectSectionContext: objectSectionContext,
    coreLogicFunctionSelectionSectionContext: selectionSectionContext,
    coreLogicFunctionsIndexCommandIds: shouldDisplayCreateCommand
      ? [CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID]
      : [],
    coreLogicFunctionPageCommandIds: [
      ...(shouldDisplayTestCommand
        ? [CORE_LOGIC_FUNCTION_TEST_COMMAND_ID]
        : []),
      ...(shouldDisplayDeleteCurrentCommand
        ? [CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID]
        : []),
    ],
  };
};
