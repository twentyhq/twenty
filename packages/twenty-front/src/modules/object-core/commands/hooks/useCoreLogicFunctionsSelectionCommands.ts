import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { getSelectedRecordsCountLabel } from '@/command-menu-item/utils/getSelectedRecordsCountLabel';
import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { CORE_LOGIC_FUNCTION_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionTestCommandId';
import { CORE_LOGIC_FUNCTIONS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsDeleteCommandId';
import { isMatchingSidePanelSearch } from '@/object-core/commands/utils/isMatchingSidePanelSearch';
import { useCoreLogicFunctionPermissions } from '@/object-core/logic-functions/hooks/useCoreLogicFunctionPermissions';
import { useSelectedCoreLogicFunctionIds } from '@/object-core/logic-functions/hooks/useSelectedCoreLogicFunctionIds';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCoreLogicFunctionsSelectionCommands = () => {
  const { t } = useLingui();
  const { isInPreviewMode } = useContext(CommandMenuContext);
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);
  const canDeleteCoreLogicFunctions = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_DELETE,
  );
  const selectedCoreLogicFunctionIds = useSelectedCoreLogicFunctionIds();
  const hasSingleSelection = selectedCoreLogicFunctionIds.length === 1;

  const { logicFunction } = useGetOneLogicFunction({
    id: selectedCoreLogicFunctionIds[0] ?? '',
    skip: !hasSingleSelection,
  });
  const { canTest } = useCoreLogicFunctionPermissions(logicFunction);

  const testCommandLabel = t`Test Function`;
  const shouldDisplayTestCommand =
    hasSingleSelection &&
    canTest &&
    !isInPreviewMode &&
    isMatchingSidePanelSearch({ label: testCommandLabel, sidePanelSearch });

  const deleteCommandLabel = hasSingleSelection
    ? t`Delete Function`
    : t`Delete Functions`;
  const shouldDisplayDeleteCommand =
    isNonEmptyArray(selectedCoreLogicFunctionIds) &&
    canDeleteCoreLogicFunctions &&
    !isInPreviewMode &&
    isMatchingSidePanelSearch({ label: deleteCommandLabel, sidePanelSearch });

  return {
    selectedCoreLogicFunctionIds,
    testCommandLabel,
    shouldDisplayTestCommand,
    deleteCommandLabel,
    shouldDisplayDeleteCommand,
    coreLogicFunctionsSelectionSectionContext: isNonEmptyArray(
      selectedCoreLogicFunctionIds,
    )
      ? {
          label: getSelectedRecordsCountLabel({
            objectMetadataItem: {
              labelSingular: t`Function`,
              labelPlural: t`Functions`,
            },
            numberOfSelectedRecords: selectedCoreLogicFunctionIds.length,
          }),
        }
      : undefined,
    coreLogicFunctionsSelectionCommandIds: [
      ...(shouldDisplayTestCommand
        ? [CORE_LOGIC_FUNCTION_TEST_COMMAND_ID]
        : []),
      ...(shouldDisplayDeleteCommand
        ? [CORE_LOGIC_FUNCTIONS_DELETE_COMMAND_ID]
        : []),
    ],
  };
};
