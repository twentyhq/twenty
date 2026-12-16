import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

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
