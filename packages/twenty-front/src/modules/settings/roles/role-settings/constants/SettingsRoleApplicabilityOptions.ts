import { msg } from '@lingui/core/macro';
import { IconKey, IconLego, IconUsers } from 'twenty-ui/icon';

export const SETTINGS_ROLE_APPLICABILITY_OPTIONS = [
  {
    key: 'canBeAssignedToUsers',
    label: msg`Assignable to Workspace Members`,
    Icon: IconUsers,
  },
  {
    key: 'canBeAssignedToAgents',
    label: msg`Assignable to Agents`,
    Icon: IconLego,
  },
  {
    key: 'canBeAssignedToApiKeys',
    label: msg`Assignable to API Keys`,
    Icon: IconKey,
  },
] as const;
