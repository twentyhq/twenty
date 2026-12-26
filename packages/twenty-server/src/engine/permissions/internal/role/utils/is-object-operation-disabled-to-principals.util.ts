/* @license Enterprise */

import { type PermissionsAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { isPermissionsPrincipalsOwningObject } from 'src/engine/permissions/internal/principal/utils/is-permissions-principals-owning-object.util';
import { isObjectOperationDisabled } from 'src/engine/permissions/internal/role/utils/is-object-operation-disabled.util';

export const isObjectOperationDisabledToPrincipals = ({
  principals,
  metadataMaps,
  flatObjectMetadata,
  operationType,
}: PermissionsAccessRequest): boolean =>
  isObjectOperationDisabled({
    objectMetadata: flatObjectMetadata,
    operationType,
  }) &&
  !isPermissionsPrincipalsOwningObject({
    principals,
    flatObjectMetadata,
  });
