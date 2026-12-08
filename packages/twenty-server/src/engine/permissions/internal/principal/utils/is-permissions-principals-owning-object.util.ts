/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const isPermissionsPrincipalsOwningObject = ({
  principals: { applicationPrincipal },
  flatObjectMetadata,
}: {
  principals: Pick<
    PermissionsPrincipalsWithRolesContext,
    'applicationPrincipal'
  >;
  flatObjectMetadata: Pick<FlatObjectMetadata, 'applicationId'>;
}): boolean =>
  applicationPrincipal.type === 'application' &&
  isDefined(applicationPrincipal.roleId) &&
  applicationPrincipal.applicationId === flatObjectMetadata.applicationId;
