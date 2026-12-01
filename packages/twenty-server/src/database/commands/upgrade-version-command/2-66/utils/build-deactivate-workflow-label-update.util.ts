import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const FORMER_LABEL = 'Deactivate Workflow';
const FORMER_SHORT_LABEL = 'Deactivate';
const CURRENT_LABEL = 'Deactivate Active Version';

export const buildDeactivateWorkflowLabelUpdate = ({
  flatCommandMenuItemByUniversalIdentifier,
  now,
}: {
  flatCommandMenuItemByUniversalIdentifier: Record<
    string,
    FlatCommandMenuItem | undefined
  >;
  now: string;
}): FlatCommandMenuItem[] => {
  const deactivateWorkflow =
    flatCommandMenuItemByUniversalIdentifier[
      STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier
    ];

  if (!isDefined(deactivateWorkflow)) {
    return [];
  }

  const shouldUpdateLabel = deactivateWorkflow.label === FORMER_LABEL;
  const shouldUpdateShortLabel =
    deactivateWorkflow.shortLabel === FORMER_SHORT_LABEL;

  if (!shouldUpdateLabel && !shouldUpdateShortLabel) {
    return [];
  }

  return [
    {
      ...deactivateWorkflow,
      label: shouldUpdateLabel ? CURRENT_LABEL : deactivateWorkflow.label,
      shortLabel: shouldUpdateShortLabel
        ? CURRENT_LABEL
        : deactivateWorkflow.shortLabel,
      updatedAt: now,
    },
  ];
};
