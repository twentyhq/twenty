import { isDefined } from 'twenty-shared/utils';

import { INBOX_OBJECT_NAMES_BY_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-66/constants/inbox-object-names-by-universal-identifier.constant';
import { appendSuffixWithinIdentifierLength } from 'src/database/commands/upgrade-version-command/2-66/utils/append-suffix-within-identifier-length.util';
import { getFlatFieldMetadataNameAndColumnNames } from 'src/database/commands/upgrade-version-command/2-66/utils/get-flat-field-metadata-name-and-column-names.util';
import { resolveAvailableOldNameSuffixes } from 'src/database/commands/upgrade-version-command/2-66/utils/resolve-available-old-name-suffixes.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { renameRelatedMorphFieldOnObjectNamesUpdate } from 'src/engine/metadata-modules/flat-object-metadata/utils/rename-related-morph-field-on-object-names-update.util';

const getOrCreateTakenFieldNames = (
  takenFieldNamesByObjectUniversalIdentifier: Map<string, Set<string>>,
  objectUniversalIdentifier: string,
): Set<string> => {
  const takenFieldNames =
    takenFieldNamesByObjectUniversalIdentifier.get(objectUniversalIdentifier) ??
    new Set<string>();

  takenFieldNamesByObjectUniversalIdentifier.set(
    objectUniversalIdentifier,
    takenFieldNames,
  );

  return takenFieldNames;
};

export const buildInboxNameCollisionFlatObjectMetadataUpdates = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  flatIndexMaps,
  now,
}: {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatIndexMaps: FlatEntityMaps<FlatIndexMetadata>;
  now: string;
}): FlatObjectMetadata[] => {
  const flatObjectMetadatas = Object.values(
    flatObjectMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined);

  const inboxObjectNames = new Set(
    Object.values(INBOX_OBJECT_NAMES_BY_UNIVERSAL_IDENTIFIER)
      .filter(isDefined)
      .flatMap(({ nameSingular, namePlural }) => [nameSingular, namePlural]),
  );

  const takenObjectNames = new Set(
    flatObjectMetadatas.flatMap(({ nameSingular, namePlural }) => [
      nameSingular,
      namePlural,
    ]),
  );

  const takenFieldNamesByObjectUniversalIdentifier = new Map<
    string,
    Set<string>
  >();

  Object.values(flatFieldMetadataMaps.byUniversalIdentifier)
    .filter(isDefined)
    .forEach((flatFieldMetadata) =>
      getFlatFieldMetadataNameAndColumnNames(flatFieldMetadata).forEach(
        (takenFieldName) =>
          getOrCreateTakenFieldNames(
            takenFieldNamesByObjectUniversalIdentifier,
            flatFieldMetadata.objectMetadataUniversalIdentifier,
          ).add(takenFieldName),
      ),
    );

  return flatObjectMetadatas
    .filter(
      ({ universalIdentifier, nameSingular, namePlural }) =>
        !isDefined(
          INBOX_OBJECT_NAMES_BY_UNIVERSAL_IDENTIFIER[universalIdentifier],
        ) &&
        (inboxObjectNames.has(nameSingular) ||
          inboxObjectNames.has(namePlural)),
    )
    .map((collidingFlatObjectMetadata) => {
      const buildSuffixedFlatObjectMetadata = (
        nameSuffix: string,
      ): FlatObjectMetadata => ({
        ...collidingFlatObjectMetadata,
        nameSingular: appendSuffixWithinIdentifierLength({
          value: collidingFlatObjectMetadata.nameSingular,
          suffix: nameSuffix,
        }),
        namePlural: appendSuffixWithinIdentifierLength({
          value: collidingFlatObjectMetadata.namePlural,
          suffix: nameSuffix,
        }),
      });

      const buildEngineRenamedSystemMorphRelationNames = (
        suffixedFlatObjectMetadata: FlatObjectMetadata,
      ) =>
        renameRelatedMorphFieldOnObjectNamesUpdate({
          fromFlatObjectMetadata: collidingFlatObjectMetadata,
          toFlatObjectMetadata: suffixedFlatObjectMetadata,
          flatFieldMetadataMaps,
          flatObjectMetadataMaps,
          flatIndexMaps,
          systemSideEffectMorphFieldsOnly: true,
        }).morphFlatFieldMetadatasToUpdate.map(
          ({ objectMetadataUniversalIdentifier, name, universalSettings }) => ({
            objectMetadataUniversalIdentifier,
            names: [name, universalSettings.joinColumnName].filter(isDefined),
          }),
        );

      const { nameSuffix, labelSuffix } = resolveAvailableOldNameSuffixes({
        isNameSuffixTaken: (candidateNameSuffix) => {
          const suffixedFlatObjectMetadata =
            buildSuffixedFlatObjectMetadata(candidateNameSuffix);

          return (
            takenObjectNames.has(suffixedFlatObjectMetadata.nameSingular) ||
            takenObjectNames.has(suffixedFlatObjectMetadata.namePlural) ||
            buildEngineRenamedSystemMorphRelationNames(
              suffixedFlatObjectMetadata,
            ).some(({ objectMetadataUniversalIdentifier, names }) =>
              names.some((name) =>
                getOrCreateTakenFieldNames(
                  takenFieldNamesByObjectUniversalIdentifier,
                  objectMetadataUniversalIdentifier,
                ).has(name),
              ),
            )
          );
        },
      });
      const suffixedFlatObjectMetadata =
        buildSuffixedFlatObjectMetadata(nameSuffix);

      takenObjectNames.add(suffixedFlatObjectMetadata.nameSingular);
      takenObjectNames.add(suffixedFlatObjectMetadata.namePlural);
      buildEngineRenamedSystemMorphRelationNames(
        suffixedFlatObjectMetadata,
      ).forEach(({ objectMetadataUniversalIdentifier, names }) =>
        names.forEach((name) =>
          getOrCreateTakenFieldNames(
            takenFieldNamesByObjectUniversalIdentifier,
            objectMetadataUniversalIdentifier,
          ).add(name),
        ),
      );

      return {
        ...suffixedFlatObjectMetadata,
        labelSingular: appendSuffixWithinIdentifierLength({
          value: collidingFlatObjectMetadata.labelSingular,
          suffix: labelSuffix,
        }),
        labelPlural: appendSuffixWithinIdentifierLength({
          value: collidingFlatObjectMetadata.labelPlural,
          suffix: labelSuffix,
        }),
        isLabelSyncedWithName: false,
        updatedAt: now,
      };
    });
};
