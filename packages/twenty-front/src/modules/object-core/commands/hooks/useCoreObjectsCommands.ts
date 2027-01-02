import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { useCoreAgentsCommands } from '@/object-core/commands/hooks/useCoreAgentsCommands';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { useCoreWebhooksCommands } from '@/object-core/commands/hooks/useCoreWebhooksCommands';
import { useCoreWorkflowsCommands } from '@/object-core/commands/hooks/useCoreWorkflowsCommands';
import { type CoreObjectCommandConfig } from '@/object-core/commands/types/CoreObjectCommandConfig';
import { type CoreObjectCommands } from '@/object-core/commands/types/CoreObjectCommands';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCoreObjectsCommands = (): CoreObjectCommands => {
  const { isInPreviewMode } = useContext(CommandMenuContext);
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);

  // each hook offers commands on its own pages only, so at most one of them does at a time
  const commandsByObject = [
    useCoreWorkflowsCommands(),
    useCoreAgentsCommands(),
    useCoreLogicFunctionsCommands(),
    useCoreWebhooksCommands(),
  ];

  const isDisplayed = ({ isAvailable, label }: CoreObjectCommandConfig) =>
    isAvailable &&
    !isInPreviewMode &&
    normalizeSearchText(label).includes(
      normalizeSearchText(sidePanelSearch.trim()),
    );

  return {
    objectCommands: commandsByObject
      .flatMap(({ objectCommands }) => objectCommands)
      .filter(isDisplayed),
    selectionCommands: commandsByObject
      .flatMap(({ selectionCommands }) => selectionCommands)
      .filter(isDisplayed),
    objectSectionContext: commandsByObject
      .map(({ objectSectionContext }) => objectSectionContext)
      .find(isDefined),
    selectionSectionContext: commandsByObject
      .map(({ selectionSectionContext }) => selectionSectionContext)
      .find(isDefined),
  };
};
