import { isDefined } from 'twenty-shared/utils';

import { appendSuffixWithinIdentifierLength } from 'src/database/commands/upgrade-version-command/2-66/utils/append-suffix-within-identifier-length.util';
import { isManyToOneFlatFieldMetadata } from 'src/database/commands/upgrade-version-command/2-66/utils/is-many-to-one-flat-field-metadata.util';
import { renameFlatFieldMetadata } from 'src/database/commands/upgrade-version-command/2-66/utils/rename-flat-field-metadata.util';
import { resolveAvailableOldNameSuffixes } from 'src/database/commands/upgrade-version-command/2-66/utils/resolve-available-old-name-suffixes.util';
import { computeCompositeFieldColumnNames } from 'src/engine/metadata-modules/field-metadata/utils/compute-composite-field-column-names.util';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

const getFlatFieldMetadataNameAndColumnNames = (
  flatFieldMetadata: FlatFieldMetadata,
): string[] => [
  flatFieldMetadata.name,
  ...(isManyToOneFlatFieldMetadata(flatFieldMetadata)
    ? [
        computeMorphOrRelationFieldJoinColumnName({
          name: flatFieldMetadata.name,
        }),
      ]
    : []),
  ...computeCompositeFieldColumnNames({
    name: flatFieldMetadata.name,
    type: flatFieldMetadata.type,
  }),
];

export const buildInboxNameCollisionFlatFieldMetadataUpdates = ({
  flatFieldMetadataMaps,
  inboxRelationFlatFieldMetadataUpdates,
  now,
}: {
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  inboxRelationFlatFieldMetadataUpdates: FlatFieldMetadata[];
  now: string;
}): FlatFieldMetadata[] => {
  const flatFieldMetadatas = Object.values(
    flatFieldMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined);

  return inboxRelationFlatFieldMetadataUpdates.flatMap(
    (inboxRelationFlatFieldMetadata) => {
      const objectFlatFieldMetadatas = flatFieldMetadatas.filter(
        ({ objectMetadataUniversalIdentifier }) =>
          objectMetadataUniversalIdentifier ===
          inboxRelationFlatFieldMetadata.objectMetadataUniversalIdentifier,
      );
      const takenNames = new Set(
        objectFlatFieldMetadatas.flatMap(
          getFlatFieldMetadataNameAndColumnNames,
        ),
      );
      const reservedNames = new Set(
        getFlatFieldMetadataNameAndColumnNames(inboxRelationFlatFieldMetadata),
      );

      return objectFlatFieldMetadatas
        .filter(
          (objectFlatFieldMetadata) =>
            objectFlatFieldMetadata.universalIdentifier !==
              inboxRelationFlatFieldMetadata.universalIdentifier &&
            getFlatFieldMetadataNameAndColumnNames(
              objectFlatFieldMetadata,
            ).some((occupiedName) => reservedNames.has(occupiedName)),
        )
        .map((collidingFlatFieldMetadata) => {
          const { nameSuffix, labelSuffix } = resolveAvailableOldNameSuffixes({
            buildCandidateNames: (candidateNameSuffix) =>
              getFlatFieldMetadataNameAndColumnNames({
                ...collidingFlatFieldMetadata,
                name: appendSuffixWithinIdentifierLength({
                  value: collidingFlatFieldMetadata.name,
                  suffix: candidateNameSuffix,
                }),
              }),
            takenNames,
          });
          const renamedFlatFieldMetadata = renameFlatFieldMetadata({
            flatFieldMetadata: collidingFlatFieldMetadata,
            name: appendSuffixWithinIdentifierLength({
              value: collidingFlatFieldMetadata.name,
              suffix: nameSuffix,
            }),
            now,
          });

          getFlatFieldMetadataNameAndColumnNames(
            renamedFlatFieldMetadata,
          ).forEach((columnName) => takenNames.add(columnName));

          return {
            ...renamedFlatFieldMetadata,
            label: appendSuffixWithinIdentifierLength({
              value: collidingFlatFieldMetadata.label,
              suffix: labelSuffix,
            }),
            isLabelSyncedWithName: false,
          };
        });
    },
  );
};
