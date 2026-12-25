import { type RoleAccess } from 'twenty-shared/application';

export type CallerRoleAccesses =
  | { type: 'system' }
  | {
      type: 'roles';
      // any of them grants
      mainRoleAccesses: RoleAccess[];
      // each of them must grant: agents, run scopes, and the application the caller acts through
      limitingRoleAccesses: RoleAccess[];
    };
