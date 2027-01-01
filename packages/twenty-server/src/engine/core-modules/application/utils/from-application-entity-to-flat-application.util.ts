import { isDefined, removePropertiesFromRecord } from 'twenty-shared/utils';

import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { APPLICATION_ENTITY_RELATION_PROPERTIES } from 'src/engine/core-modules/application/constants/application-entity-relation-properties.constant';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

export const fromApplicationEntityToFlatApplication = ({
  applicationEntity,
  roleIdToUniversalIdentifierMap,
}: {
  applicationEntity: ApplicationEntity;
  roleIdToUniversalIdentifierMap: ReadonlyMap<string, string | undefined>;
}): FlatApplication => ({
  ...removePropertiesFromRecord(
    applicationEntity,
    APPLICATION_ENTITY_RELATION_PROPERTIES,
  ),
  requestedRoleUniversalIdentifier: isDefined(applicationEntity.requestedRoleId)
    ? (roleIdToUniversalIdentifierMap.get(applicationEntity.requestedRoleId) ??
      null)
    : null,
});
