import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { buildFullAccessFlatRole } from 'src/engine/metadata-modules/flat-role/utils/build-full-access-flat-role.util';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';

export const buildWorkspaceCustomApplicationAdminFlatRole = ({
  workspaceId,
  ownerFlatApplication,
}: {
  workspaceId: string;
  ownerFlatApplication: Pick<FlatApplication, 'id' | 'universalIdentifier'>;
}): FlatRole =>
  buildFullAccessFlatRole({
    universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
    label: 'Admin',
    description: 'Admin role',
    icon: 'IconUserCog',
    isAssignable: true,
    workspaceId,
    ownerFlatApplication,
  });
