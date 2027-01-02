import {
  WORKSPACE_CUSTOM_APPLICATION_GRANTED_ROLE_LABEL,
  WORKSPACE_CUSTOM_APPLICATION_GRANTED_ROLE_UNIVERSAL_IDENTIFIER,
} from 'src/engine/core-modules/application/constants/workspace-custom-application-granted-role.constant';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { buildFullAccessFlatRole } from 'src/engine/metadata-modules/flat-role/utils/build-full-access-flat-role.util';

export const buildWorkspaceCustomApplicationGrantedFlatRole = ({
  workspaceId,
  workspaceCustomFlatApplication,
}: {
  workspaceId: string;
  workspaceCustomFlatApplication: Pick<
    FlatApplication,
    'id' | 'universalIdentifier'
  >;
}): FlatRole =>
  buildFullAccessFlatRole({
    universalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_GRANTED_ROLE_UNIVERSAL_IDENTIFIER,
    label: WORKSPACE_CUSTOM_APPLICATION_GRANTED_ROLE_LABEL,
    description: 'Default role of the workspace custom application',
    icon: 'IconApps',
    isAssignable: false,
    workspaceId,
    ownerFlatApplication: workspaceCustomFlatApplication,
  });
