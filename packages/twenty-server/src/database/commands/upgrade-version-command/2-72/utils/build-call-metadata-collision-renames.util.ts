import { isDefined } from 'twenty-shared/utils';

import { appendSuffixWithinIdentifierLength } from 'src/database/commands/upgrade-version-command/2-66/utils/append-suffix-within-identifier-length.util';
import { getFlatFieldMetadataNameAndColumnNames } from 'src/database/commands/upgrade-version-command/2-66/utils/get-flat-field-metadata-name-and-column-names.util';
import { renameFlatFieldMetadata } from 'src/database/commands/upgrade-version-command/2-66/utils/rename-flat-field-metadata.util';
import { resolveAvailableOldNameSuffixes } from 'src/database/commands/upgrade-version-command/2-66/utils/resolve-available-old-name-suffixes.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { renameRelatedMorphFieldOnObjectNamesUpdate } from 'src/engine/metadata-modules/flat-object-metadata/utils/rename-related-morph-field-on-object-names-update.util';

const MAX_RENAME_ATTEMPTS = 100;

const resolveAvailableOldNameSuffixesOrThrow = ({
  name,
  isNameSuffixTaken,
}: {
  name: string;
  isNameSuffixTaken: (nameSuffix: string) => boolean;
}): ReturnType<typeof resolveAvailableOldNameSuffixes> => {
  let attemptCount = 0;

  return resolveAvailableOldNameSuffixes({
    isNameSuffixTaken: (nameSuffix) => {
      attemptCount++;

      if (attemptCount > MAX_RENAME_ATTEMPTS) {
        throw new Error(
          `Could not find an available old name for ${name} after ${MAX_RENAME_ATTEMPTS} attempts`,
        );
      }

      return isNameSuffixTaken(nameSuffix);
    },
  });
};

const getOrCreateTakenFieldNames = ({
  takenFieldNamesByObjectUniversalIdentifier,
  objectUniversalIdentifier,
}: {
  takenFieldNamesByObjectUniversalIdentifier: Map<string, Set<string>>;
  objectUniversalIdentifier: string;
}): Set<string> => {
  const takenFieldNames =
    takenFieldNamesByObjectUniversalIdentifier.get(objectUniversalIdentifier) ??
    new Set<string>();

  takenFieldNamesByObjectUniversalIdentifier.set(
    objectUniversalIdentifier,
    takenFieldNames,
  );

  return takenFieldNames;
};

const buildTakenFieldNamesByObjectUniversalIdentifier = (
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >,
): Map<string, Set<string>> => {
  const takenFieldNamesByObjectUniversalIdentifier = new Map<
    string,
    Set<string>
  >();

  Object.values(flatFieldMetadataMaps.byUniversalIdentifier)
    .filter(isDefined)
    .forEach((flatFieldMetadata) =>
      getFlatFieldMetadataNameAndColumnNames(flatFieldMetadata).forEach(
        (takenFieldName) =>
          getOrCreateTakenFieldNames({
            takenFieldNamesByObjectUniversalIdentifier,
            objectUniversalIdentifier:
              flatFieldMetadata.objectMetadataUniversalIdentifier,
          }).add(takenFieldName),
      ),
    );

  return takenFieldNamesByObjectUniversalIdentifier;
};

export const buildCallObjectCollisionRenameUpdates = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  flatIndexMaps,
  callFlatObjectMetadatasToCreate,
  now,
}: {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatIndexMaps: FlatEntityMaps<FlatIndexMetadata>;
  callFlatObjectMetadatasToCreate: Pick<
    FlatObjectMetadata,
    'nameSingular' | 'namePlural'
  >[];
  now: string;
}): FlatObjectMetadata[] => {
  const flatObjectMetadatas = Object.values(
    flatObjectMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined);
  const callObjectNames = new Set(
    callFlatObjectMetadatasToCreate.flatMap(({ nameSingular, namePlural }) => [
      nameSingular,
      namePlural,
    ]),
  );
  const takenObjectNames = new Set(
    flatObjectMetadatas.flatMap(({ nameSingular, namePlural }) => [
      nameSingular,
      namePlural,
    ]),
  );
  const takenFieldNamesByObjectUniversalIdentifier =
    buildTakenFieldNamesByObjectUniversalIdentifier(flatFieldMetadataMaps);

  return flatObjectMetadatas
    .filter(
      ({ nameSingular, namePlural }) =>
        callObjectNames.has(nameSingular) || callObjectNames.has(namePlural),
    )
    .map((collidingFlatObjectMetadata) => {
      // Suffixing a long singular name would overflow the system relation names derived from it
      const suffixCollidingName = (name: string, nameSuffix: string): string =>
        callObjectNames.has(name)
          ? appendSuffixWithinIdentifierLength({
              value: name,
              suffix: nameSuffix,
            })
          : name;
      const buildSuffixedFlatObjectMetadata = (
        nameSuffix: string,
      ): FlatObjectMetadata => ({
        ...collidingFlatObjectMetadata,
        nameSingular: suffixCollidingName(
          collidingFlatObjectMetadata.nameSingular,
          nameSuffix,
        ),
        namePlural: suffixCollidingName(
          collidingFlatObjectMetadata.namePlural,
          nameSuffix,
        ),
      });

      // The engine renames the system relations pointing to the object along with it
      const buildEngineRenamedSystemRelationNames = (
        suffixedFlatObjectMetadata: FlatObjectMetadata,
      ) =>
        suffixedFlatObjectMetadata.nameSingular ===
        collidingFlatObjectMetadata.nameSingular
          ? []
          : renameRelatedMorphFieldOnObjectNamesUpdate({
              fromFlatObjectMetadata: collidingFlatObjectMetadata,
              toFlatObjectMetadata: suffixedFlatObjectMetadata,
              flatFieldMetadataMaps,
              flatObjectMetadataMaps,
              flatIndexMaps,
              systemSideEffectMorphFieldsOnly: true,
            }).morphFlatFieldMetadatasToUpdate.map(
              ({
                objectMetadataUniversalIdentifier,
                name,
                universalSettings,
              }) => ({
                objectMetadataUniversalIdentifier,
                names: [name, universalSettings.joinColumnName].filter(
                  isDefined,
                ),
              }),
            );

      const { nameSuffix, labelSuffix } =
        resolveAvailableOldNameSuffixesOrThrow({
          name: collidingFlatObjectMetadata.nameSingular,
          isNameSuffixTaken: (candidateNameSuffix) => {
            const suffixedFlatObjectMetadata =
              buildSuffixedFlatObjectMetadata(candidateNameSuffix);

            return (
              [
                suffixedFlatObjectMetadata.nameSingular,
                suffixedFlatObjectMetadata.namePlural,
              ].some(
                (name) =>
                  name !== collidingFlatObjectMetadata.nameSingular &&
                  name !== collidingFlatObjectMetadata.namePlural &&
                  takenObjectNames.has(name),
              ) ||
              buildEngineRenamedSystemRelationNames(
                suffixedFlatObjectMetadata,
              ).some(({ objectMetadataUniversalIdentifier, names }) =>
                names.some((name) =>
                  getOrCreateTakenFieldNames({
                    takenFieldNamesByObjectUniversalIdentifier,
                    objectUniversalIdentifier:
                      objectMetadataUniversalIdentifier,
                  }).has(name),
                ),
              )
            );
          },
        });
      const suffixedFlatObjectMetadata =
        buildSuffixedFlatObjectMetadata(nameSuffix);

      takenObjectNames.add(suffixedFlatObjectMetadata.nameSingular);
      takenObjectNames.add(suffixedFlatObjectMetadata.namePlural);
      buildEngineRenamedSystemRelationNames(suffixedFlatObjectMetadata).forEach(
        ({ objectMetadataUniversalIdentifier, names }) =>
          names.forEach((name) =>
            getOrCreateTakenFieldNames({
              takenFieldNamesByObjectUniversalIdentifier,
              objectUniversalIdentifier: objectMetadataUniversalIdentifier,
            }).add(name),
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

export const buildCallFieldCollisionRenameUpdates = ({
  flatFieldMetadataMaps,
  callFlatFieldMetadatasToCreate,
  now,
}: {
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
  callFlatFieldMetadatasToCreate: FlatFieldMetadata[];
  now: string;
}): FlatFieldMetadata[] => {
  const flatFieldMetadatas = Object.values(
    flatFieldMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined);
  const takenFieldNamesByObjectUniversalIdentifier =
    buildTakenFieldNamesByObjectUniversalIdentifier(flatFieldMetadataMaps);
  const renamedUniversalIdentifiers = new Set<string>();

  return callFlatFieldMetadatasToCreate.flatMap((callFlatFieldMetadata) => {
    const reservedNames = new Set(
      getFlatFieldMetadataNameAndColumnNames(callFlatFieldMetadata),
    );
    const takenNames = getOrCreateTakenFieldNames({
      takenFieldNamesByObjectUniversalIdentifier,
      objectUniversalIdentifier:
        callFlatFieldMetadata.objectMetadataUniversalIdentifier,
    });

    return flatFieldMetadatas
      .filter(
        (flatFieldMetadata) =>
          flatFieldMetadata.objectMetadataUniversalIdentifier ===
            callFlatFieldMetadata.objectMetadataUniversalIdentifier &&
          !renamedUniversalIdentifiers.has(
            flatFieldMetadata.universalIdentifier,
          ) &&
          getFlatFieldMetadataNameAndColumnNames(flatFieldMetadata).some(
            (occupiedName) => reservedNames.has(occupiedName),
          ),
      )
      .map((collidingFlatFieldMetadata) => {
        const buildSuffixedName = (nameSuffix: string): string =>
          appendSuffixWithinIdentifierLength({
            value: collidingFlatFieldMetadata.name,
            suffix: nameSuffix,
          });
        const { nameSuffix, labelSuffix } =
          resolveAvailableOldNameSuffixesOrThrow({
            name: collidingFlatFieldMetadata.name,
            isNameSuffixTaken: (candidateNameSuffix) =>
              getFlatFieldMetadataNameAndColumnNames({
                ...collidingFlatFieldMetadata,
                name: buildSuffixedName(candidateNameSuffix),
              }).some((candidateName) => takenNames.has(candidateName)),
          });
        const renamedFlatFieldMetadata = renameFlatFieldMetadata({
          flatFieldMetadata: collidingFlatFieldMetadata,
          name: buildSuffixedName(nameSuffix),
          now,
        });

        getFlatFieldMetadataNameAndColumnNames(
          renamedFlatFieldMetadata,
        ).forEach((occupiedName) => takenNames.add(occupiedName));
        renamedUniversalIdentifiers.add(
          collidingFlatFieldMetadata.universalIdentifier,
        );

        return {
          ...renamedFlatFieldMetadata,
          label: appendSuffixWithinIdentifierLength({
            value: collidingFlatFieldMetadata.label,
            suffix: labelSuffix,
          }),
          isLabelSyncedWithName: false,
        };
      });
  });
};
