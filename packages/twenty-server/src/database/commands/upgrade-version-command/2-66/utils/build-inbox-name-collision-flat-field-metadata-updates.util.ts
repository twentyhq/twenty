import { isDefined } from 'twenty-shared/utils';

import { appendSuffixWithinIdentifierLength } from 'src/database/commands/upgrade-version-command/2-66/utils/append-suffix-within-identifier-length.util';
import { getFlatFieldMetadataNameAndColumnNames } from 'src/database/commands/upgrade-version-command/2-66/utils/get-flat-field-metadata-name-and-column-names.util';
import { renameFlatFieldMetadata } from 'src/database/commands/upgrade-version-command/2-66/utils/rename-flat-field-metadata.util';
import { resolveAvailableOldNameSuffixes } from 'src/database/commands/upgrade-version-command/2-66/utils/resolve-available-old-name-suffixes.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

export const buildInboxNameCollisionFlatFieldMetadataUpdates = ({
  flatFieldMetadataMaps,
  inboxRelationFlatFieldMetadataUpdates,
  now,
}: {
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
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
            isNameSuffixTaken: (candidateNameSuffix) =>
              getFlatFieldMetadataNameAndColumnNames({
                ...collidingFlatFieldMetadata,
                name: appendSuffixWithinIdentifierLength({
                  value: collidingFlatFieldMetadata.name,
                  suffix: candidateNameSuffix,
                }),
              }).some((candidateName) => takenNames.has(candidateName)),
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
