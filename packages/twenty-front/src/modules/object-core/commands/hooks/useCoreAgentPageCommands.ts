import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { useCanDeleteCoreAgent } from '@/object-core/agents/hooks/useCanDeleteCoreAgent';
import { useCanTestCoreAgent } from '@/object-core/agents/hooks/useCanTestCoreAgent';
import { useCurrentCoreAgent } from '@/object-core/agents/hooks/useCurrentCoreAgent';
import { CORE_AGENT_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentDeleteCurrentCommandId';
import { CORE_AGENT_SHARE_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentShareCommandId';
import { CORE_AGENT_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentTestCommandId';
import { isMatchingSidePanelSearch } from '@/object-core/commands/utils/isMatchingSidePanelSearch';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useCoreAgentPageCommands = () => {
  const { t } = useLingui();
  const { isInPreviewMode } = useContext(CommandMenuContext);
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);
  const currentCoreAgent = useCurrentCoreAgent();
  const canDeleteCurrentCoreAgent = useCanDeleteCoreAgent(currentCoreAgent);
  const isMetadataSharingEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
  );
  const canTestCurrentCoreAgent = useCanTestCoreAgent(currentCoreAgent);

  const testCommandLabel = t`Test Agent`;
  const shouldDisplayTestCommand =
    canTestCurrentCoreAgent &&
    !isInPreviewMode &&
    isMatchingSidePanelSearch({ label: testCommandLabel, sidePanelSearch });

  const shareCommandLabel = t`Share Agent`;
  const shouldDisplayShareCommand =
    isDefined(currentCoreAgent) &&
    isMetadataSharingEnabled &&
    !isInPreviewMode &&
    isMatchingSidePanelSearch({ label: shareCommandLabel, sidePanelSearch });

  const deleteCurrentCommandLabel = t`Delete Agent`;
  const shouldDisplayDeleteCurrentCommand =
    canDeleteCurrentCoreAgent &&
    !isInPreviewMode &&
    isMatchingSidePanelSearch({
      label: deleteCurrentCommandLabel,
      sidePanelSearch,
    });

  return {
    currentCoreAgent,
    testCommandLabel,
    shouldDisplayTestCommand,
    shareCommandLabel,
    shouldDisplayShareCommand,
    deleteCurrentCommandLabel,
    shouldDisplayDeleteCurrentCommand,
    coreAgentPageCommandIds: [
      ...(shouldDisplayTestCommand ? [CORE_AGENT_TEST_COMMAND_ID] : []),
      ...(shouldDisplayShareCommand ? [CORE_AGENT_SHARE_COMMAND_ID] : []),
      ...(shouldDisplayDeleteCurrentCommand
        ? [CORE_AGENT_DELETE_CURRENT_COMMAND_ID]
        : []),
    ],
  };
};
