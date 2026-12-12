import { type ChannelContentViewer } from 'src/engine/permissions/record-read-custom-permissions/types/channel-content-viewer.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const buildChannelContentViewerFromPrincipals = ({
  workspaceId,
  mainPrincipal,
  applicationPrincipal,
}: Pick<
  PermissionsPrincipalsWithRolesContext,
  'workspaceId' | 'mainPrincipal' | 'applicationPrincipal'
>): ChannelContentViewer => {
  if (mainPrincipal.type === 'application') {
    return { workspaceId, applicationId: mainPrincipal.applicationId };
  }

  if (
    mainPrincipal.type === 'agent' &&
    applicationPrincipal.type === 'application'
  ) {
    return { workspaceId, applicationId: applicationPrincipal.applicationId };
  }

  return { workspaceId };
};
