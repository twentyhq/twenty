import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { fromEntityToScalarEntity } from 'src/engine/metadata-modules/flat-entity/utils/from-entity-to-scalar-entity.util';
import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';
import { resolveManyToOneRelationIdsToUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-many-to-one-relation-ids-to-universal-identifiers.util';

export const fromRoleApplicationEntityToFlatRoleApplication = (
  args: FromEntityToFlatEntityArgs<'roleApplication'>,
): FlatRoleApplication => {
  const {
    entity: roleApplicationEntity,
    applicationIdToUniversalIdentifierMap,
  } = args;

  const roleApplicationScalarEntity = fromEntityToScalarEntity({
    metadataName: 'roleApplication',
    entity: roleApplicationEntity,
  });

  const relationUniversalIdentifiers =
    resolveManyToOneRelationIdsToUniversalIdentifiers({
      metadataName: 'roleApplication',
      ...args,
    });

  const authorizedApplicationUniversalIdentifier =
    applicationIdToUniversalIdentifierMap.get(
      roleApplicationEntity.authorizedApplicationId,
    );

  if (!isDefined(authorizedApplicationUniversalIdentifier)) {
    throw new FlatEntityMapsException(
      `Application with id ${roleApplicationEntity.authorizedApplicationId} not found for roleApplication ${roleApplicationEntity.id}`,
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
    );
  }

  return {
    ...roleApplicationScalarEntity,
    ...relationUniversalIdentifiers,
    authorizedApplicationUniversalIdentifier,
  };
};
