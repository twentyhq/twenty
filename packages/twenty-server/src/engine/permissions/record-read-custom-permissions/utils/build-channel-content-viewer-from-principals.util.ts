import { type ChannelContentViewer } from 'src/engine/permissions/record-read-custom-permissions/types/channel-content-viewer.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const buildChannelContentViewerFromPrincipals = ({
  workspaceId,
  mainPrincipal,
}: PermissionsPrincipalsWithRolesContext): ChannelContentViewer => ({
  workspaceId,
  applicationId:
    mainPrincipal.type === 'application'
      ? mainPrincipal.applicationId
      : undefined,
});
