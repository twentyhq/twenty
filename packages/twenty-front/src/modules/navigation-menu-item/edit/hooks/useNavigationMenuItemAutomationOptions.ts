import { useLingui } from '@lingui/react/macro';

import {
  PermissionFlagType,
  type NavigationMenuItem,
} from '~/generated-metadata/graphql';

import { useNavigationMenuItemAgentOptions } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemAgentOptions';
import { type NewNavigationMenuItemInput } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { useNavigationMenuItemWorkflowOptions } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemWorkflowOptions';
import { compareAlreadyInSidebarLast } from '@/navigation-menu-item/edit/utils/compareAlreadyInSidebarLast';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';

type UseNavigationMenuItemAutomationOptionsParams = {
  search: string;
  skip: boolean;
  currentItems: NavigationMenuItem[];
  addItem: (input: NewNavigationMenuItemInput) => void;
};

export const useNavigationMenuItemAutomationOptions = ({
  search,
  skip,
  currentItems,
  addItem,
}: UseNavigationMenuItemAutomationOptionsParams) => {
  const { t } = useLingui();
  const hasWorkflowsPermission = useHasPermissionFlag(
    PermissionFlagType.WORKFLOW_READ,
  );
  const canReadAgents = useHasPermissionFlag(PermissionFlagType.AGENT_READ);

  const { workflowOptions, workflowOptionsLoading } =
    useNavigationMenuItemWorkflowOptions({
      search,
      skip: skip || !hasWorkflowsPermission,
      currentItems,
      addItem,
    });
  const { agentOptions, agentOptionsLoading } =
    useNavigationMenuItemAgentOptions({
      skip: skip || !canReadAgents,
      currentItems,
      addItem,
    });

  return {
    hasAutomationAccess: hasWorkflowsPermission || canReadAgents,
    automationItemGroups: [
      {
        label: t`Agents`,
        items: agentOptions.toSorted(compareAlreadyInSidebarLast),
      },
      {
        label: t`Workflows`,
        items: workflowOptions.toSorted(compareAlreadyInSidebarLast),
      },
    ],
    automationLoading: workflowOptionsLoading || agentOptionsLoading,
  };
};
