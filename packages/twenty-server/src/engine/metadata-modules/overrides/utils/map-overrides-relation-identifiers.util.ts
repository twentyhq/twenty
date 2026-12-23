import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { type OverrideRelationIdentifierResolver } from 'src/engine/metadata-modules/overrides/types/override-relation-identifier-resolver.type';
import { getManyToOneRelations } from 'src/engine/metadata-modules/overrides/utils/get-many-to-one-relations.util';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';
import { omitOverridesWithMissingRelations } from 'src/engine/metadata-modules/overrides/utils/omit-overrides-with-missing-relations.util';

export const mapOverridesRelationIdentifiers = <
  TEntry extends object,
  TMappedEntry extends object,
>({
  metadataName,
  overrides,
  sourceKey,
  targetKey,
  resolveIdentifier,
}: {
  metadataName: AllMetadataName;
  overrides: AuthoredOverrides<TEntry>;
  sourceKey: 'foreignKey' | 'universalForeignKey';
  targetKey: 'foreignKey' | 'universalForeignKey';
  resolveIdentifier: OverrideRelationIdentifierResolver;
}): AuthoredOverrides<TMappedEntry> => {
  const relationBySourceProperty = new Map(
    getManyToOneRelations(metadataName).map((relation) => [
      relation[sourceKey],
      relation,
    ]),
  );

  return mapAuthoredOverrideEntries({
    metadataName,
    overrides: omitOverridesWithMissingRelations({
      metadataName,
      overrides,
      relationKey: sourceKey,
      resolveIdentifier,
    }),
    mapEntry: (entry: TEntry) =>
      Object.fromEntries(
        Object.entries(entry).map(([property, value]) => {
          const relation = relationBySourceProperty.get(property);

          if (!isDefined(relation)) {
            return [property, value];
          }

          return [
            relation[targetKey],
            isDefined(value)
              ? (resolveIdentifier({
                  relatedMetadataName: relation.metadataName,
                  identifier: value,
                }) ?? null)
              : null,
          ];
        }),
      ) as TMappedEntry,
  });
};
