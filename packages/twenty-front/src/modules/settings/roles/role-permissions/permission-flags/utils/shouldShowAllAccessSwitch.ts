import { type Role } from '~/generated-metadata/graphql';

export const shouldShowAllAccessSwitch = ({
  role,
  hasAllAccess,
}: {
  role: Pick<Role, 'canBeAssignedToAgents' | 'canBeAssignedToUsers'>;
  hasAllAccess: boolean;
}) => hasAllAccess || !role.canBeAssignedToAgents || role.canBeAssignedToUsers;
