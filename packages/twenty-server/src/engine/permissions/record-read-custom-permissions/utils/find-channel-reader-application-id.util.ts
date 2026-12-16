import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

// Only an application reading for itself, or through one of its agents, owns the channels it created
export const findChannelReaderApplicationId = ({
  mainPrincipal,
  applicationPrincipal,
}: Pick<
  PermissionsPrincipalsWithRolesContext,
  'mainPrincipal' | 'applicationPrincipal'
>): string | undefined =>
  (mainPrincipal.type === 'application' || mainPrincipal.type === 'agent') &&
  applicationPrincipal.type === 'application'
    ? applicationPrincipal.applicationId
    : undefined;
