import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconBrandTypescript } from 'twenty-ui/icon';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { type CommandMenuItemSectionContext } from '@/command-menu-item/types/CommandMenuItemSectionContext';
import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionDeleteCurrentCommandId';
import { CORE_LOGIC_FUNCTION_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionTestCommandId';
import { CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsCreateCommandId';
import { CORE_LOGIC_FUNCTIONS_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsFiltersCommandId';
import { isMatchingSidePanelSearch } from '@/object-core/commands/utils/isMatchingSidePanelSearch';
import { useCoreLogicFunctionPermissions } from '@/object-core/logic-functions/hooks/useCoreLogicFunctionPermissions';
import { useCurrentCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCurrentCoreLogicFunction';
import { useIsCoreLogicFunctionsIndexPage } from '@/object-core/logic-functions/hooks/useIsCoreLogicFunctionsIndexPage';
import { useSelectedCoreLogicFunctionIds } from '@/object-core/logic-functions/hooks/useSelectedCoreLogicFunctionIds';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

export const useCoreLogicFunctionsCommands = () => {
  const { t } = useLingui();
  const { isInPreviewMode } = useContext(CommandMenuContext);
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);
  const isFunctionsPageEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_FUNCTIONS_PAGE_ENABLED,
  );
  const canRead = useHasPermissionFlag(PermissionFlagType.LOGIC_FUNCTION_READ);
  const arePagesAvailable = isFunctionsPageEnabled && canRead;
  const isIndexPage = useIsCoreLogicFunctionsIndexPage() && arePagesAvailable;
  const matchedCoreLogicFunction = useCurrentCoreLogicFunction();
  const currentCoreLogicFunction = arePagesAvailable
    ? matchedCoreLogicFunction
    : undefined;
  const { logicFunction: currentLogicFunctionDetail } = useGetOneLogicFunction({
    id: currentCoreLogicFunction?.id ?? '',
    skip: !isDefined(currentCoreLogicFunction),
  });
  const canCreate = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_CREATE,
  );
  const { canTest } = useCoreLogicFunctionPermissions(
    currentLogicFunctionDetail,
  );
  const { canDelete } = useCoreLogicFunctionPermissions(
    currentCoreLogicFunction,
  );

  const selectedCoreLogicFunctionIds = useSelectedCoreLogicFunctionIds();

  const createCommandLabel = t`Create Function`;
  const shouldDisplayCreateCommand =
    isIndexPage &&
    !isNonEmptyArray(selectedCoreLogicFunctionIds) &&
    !isInPreviewMode &&
    canCreate &&
    isMatchingSidePanelSearch({ label: createCommandLabel, sidePanelSearch });

  const filtersCommandLabel = t`Filter functions`;
  const shouldDisplayFiltersCommand =
    isIndexPage &&
    !isInPreviewMode &&
    isMatchingSidePanelSearch({ label: filtersCommandLabel, sidePanelSearch });

  const testCommandLabel = t`Test Function`;
  const shouldDisplayTestCommand =
    canTest &&
    !isInPreviewMode &&
    isMatchingSidePanelSearch({ label: testCommandLabel, sidePanelSearch });

  const deleteCurrentCommandLabel = t`Delete Function`;
  const shouldDisplayDeleteCurrentCommand =
    canDelete &&
    !isInPreviewMode &&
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
    filtersCommandLabel,
    shouldDisplayFiltersCommand,
    testCommandLabel,
    shouldDisplayTestCommand,
    deleteCurrentCommandLabel,
    shouldDisplayDeleteCurrentCommand,
    coreLogicFunctionsObjectSectionContext: objectSectionContext,
    coreLogicFunctionSelectionSectionContext: selectionSectionContext,
    coreLogicFunctionsIndexCommandIds: [
      ...(shouldDisplayCreateCommand
        ? [CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID]
        : []),
      ...(shouldDisplayFiltersCommand
        ? [CORE_LOGIC_FUNCTIONS_FILTERS_COMMAND_ID]
        : []),
    ],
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
