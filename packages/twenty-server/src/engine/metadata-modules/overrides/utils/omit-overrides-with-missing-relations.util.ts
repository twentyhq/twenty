import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { LINKED_OVERRIDE_PROPERTIES_BY_METADATA_NAME } from 'src/engine/metadata-modules/overrides/constants/linked-override-properties-by-metadata-name.constant';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { type OverrideRelationIdentifierResolver } from 'src/engine/metadata-modules/overrides/types/override-relation-identifier-resolver.type';
import { getManyToOneRelations } from 'src/engine/metadata-modules/overrides/utils/get-many-to-one-relations.util';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';

// No foreign key protects overrides: one referencing something that is gone
// stops applying, which brings the owner's value back
export const omitOverridesWithMissingRelations = <TEntry extends object>({
  metadataName,
  overrides,
  relationKey,
  resolveIdentifier,
}: {
  metadataName: AllMetadataName;
  overrides: AuthoredOverrides<TEntry>;
  relationKey: 'foreignKey' | 'universalForeignKey';
  resolveIdentifier: OverrideRelationIdentifierResolver;
}): AuthoredOverrides<TEntry> => {
  const relations = getManyToOneRelations(metadataName);
  const linkedProperties =
    LINKED_OVERRIDE_PROPERTIES_BY_METADATA_NAME[metadataName] ?? [];

  return mapAuthoredOverrideEntries({
    metadataName,
    overrides,
    mapEntry: (entry: TEntry) => {
      const valueByProperty = new Map<string, unknown>(Object.entries(entry));
      const missingProperties = relations
        .filter((relation) => {
          const identifier = valueByProperty.get(relation[relationKey]);

          return (
            typeof identifier === 'string' &&
            !isDefined(
              resolveIdentifier({
                relatedMetadataName: relation.metadataName,
                identifier,
              }),
            )
          );
        })
        .map(({ foreignKey }) => foreignKey);

      if (missingProperties.length === 0) {
        return entry;
      }

      const omittedProperties = new Set(
        missingProperties
          .flatMap((property) =>
            linkedProperties.includes(property) ? linkedProperties : [property],
          )
          .map(
            (property) =>
              relations.find(({ foreignKey }) => foreignKey === property)?.[
                relationKey
              ] ?? property,
          ),
      );

      return Object.fromEntries(
        [...valueByProperty].filter(
          ([property]) => !omittedProperties.has(property),
        ),
      ) as TEntry;
    },
  });
};
