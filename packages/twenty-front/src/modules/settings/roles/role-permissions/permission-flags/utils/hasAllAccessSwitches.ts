import { type Role } from '~/generated-metadata/graphql';

export const hasAllAccessSwitches = ({
  canBeAssignedToAgents,
  canBeAssignedToUsers,
}: Pick<Role, 'canBeAssignedToAgents' | 'canBeAssignedToUsers'>) =>
  !canBeAssignedToAgents || canBeAssignedToUsers;
