import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const isChannelVisibilityEnforcedByPrincipalBaseAccessRoleForPrincipals =
  ({
    mainPrincipal,
  }: Pick<PermissionsPrincipalsWithRolesContext, 'mainPrincipal'>): boolean =>
    mainPrincipal.type === 'workspaceMember';
