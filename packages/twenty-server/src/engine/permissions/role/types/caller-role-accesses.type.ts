import { type RoleAccess } from 'twenty-shared/application';

export type CallerRoleAccesses =
  | { type: 'system' }
  | {
      type: 'roles';
      // any of them grants
      mainRoleAccesses: RoleAccess[];
      // each of them must grant, a run scope included
      limitingRoleAccesses: RoleAccess[];
      // the role of the application the caller acts through, which limits everything but that application's own resources
      actingApplication?: { applicationId: string; roleAccess: RoleAccess };
      // set for an application's own token, which reaches that application's resources unchecked
      ownApplicationId?: string;
    };
