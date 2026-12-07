import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CALL_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/database/commands/upgrade-version-command/2-71/utils/collect-call-standard-universal-identifiers.util';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const MAX_RENAME_ATTEMPTS = 100;

const CALL_OBJECT_NAMES = new Set<string>([
  'call',
  'calls',
  'callParticipant',
  'callParticipants',
  'callTarget',
  'callTargets',
]);

// callId is the join column of callRecording.call, so a field with that name blocks it too
const CALL_RELATION_FIELD_DEFINITIONS = [
  ...['call', 'callId'].map((name) => ({
    objectUniversalIdentifier:
      STANDARD_OBJECTS.callRecording.universalIdentifier,
    universalIdentifier:
      STANDARD_OBJECTS.callRecording.fields.call.universalIdentifier,
    name,
  })),
  ...(['person', 'company', 'opportunity'] as const).map((objectName) => ({
    objectUniversalIdentifier: STANDARD_OBJECTS[objectName].universalIdentifier,
    universalIdentifier:
      STANDARD_OBJECTS[objectName].fields.callTargets.universalIdentifier,
    name: 'callTargets',
  })),
  ...(['person', 'workspaceMember'] as const).map((objectName) => ({
    objectUniversalIdentifier: STANDARD_OBJECTS[objectName].universalIdentifier,
    universalIdentifier:
      STANDARD_OBJECTS[objectName].fields.callParticipants.universalIdentifier,
    name: 'callParticipants',
  })),
];

const hasJoinColumn = (fieldMetadata: FlatFieldMetadata): boolean =>
  isMorphOrRelationFlatFieldMetadata(fieldMetadata) &&
  fieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE;

const findAvailableNameOrThrow = ({
  baseName,
  takenNames,
  shouldReserveJoinColumnName = false,
}: {
  baseName: string;
  takenNames: Set<string>;
  shouldReserveJoinColumnName?: boolean;
}): string => {
  for (let attempt = 0; attempt < MAX_RENAME_ATTEMPTS; attempt++) {
    const suffix = attempt === 0 ? 'Old' : `Old${attempt + 1}`;
    const candidate = `${baseName}${suffix}`;
    const candidateNames = shouldReserveJoinColumnName
      ? [
          candidate,
          computeMorphOrRelationFieldJoinColumnName({ name: candidate }),
        ]
      : [candidate];

    if (candidateNames.every((name) => !takenNames.has(name))) {
      candidateNames.forEach((name) => takenNames.add(name));

      return candidate;
    }
  }

  throw new Error(
    `Could not find an available old name for ${baseName} after ${MAX_RENAME_ATTEMPTS} attempts`,
  );
};

export const buildCallObjectCollisionRenameUpdates = ({
  flatObjectMetadataMaps,
  now,
}: {
  flatObjectMetadataMaps: Pick<
    FlatEntityMaps<FlatObjectMetadata>,
    'byUniversalIdentifier'
  >;
  now: string;
}): FlatObjectMetadata[] => {
  const allObjects = Object.values(
    flatObjectMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined);
  const takenNames = new Set(
    allObjects.flatMap(({ nameSingular, namePlural }) => [
      nameSingular,
      namePlural,
    ]),
  );

  return allObjects
    .filter(
      (objectMetadata) =>
        !CALL_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.includes(
          objectMetadata.universalIdentifier,
        ) &&
        [objectMetadata.nameSingular, objectMetadata.namePlural].some((name) =>
          CALL_OBJECT_NAMES.has(name),
        ),
    )
    .map((objectMetadata) => ({
      ...objectMetadata,
      nameSingular: findAvailableNameOrThrow({
        baseName: objectMetadata.nameSingular,
        takenNames,
      }),
      namePlural: findAvailableNameOrThrow({
        baseName: objectMetadata.namePlural,
        takenNames,
      }),
      labelSingular: `${objectMetadata.labelSingular} (Old)`,
      labelPlural: `${objectMetadata.labelPlural} (Old)`,
      isLabelSyncedWithName: false,
      updatedAt: now,
    }));
};

export const buildCallFieldCollisionRenameUpdates = ({
  flatFieldMetadataMaps,
  now,
}: {
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
  now: string;
}): FlatFieldMetadata[] => {
  const allFields = Object.values(
    flatFieldMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined);
  const takenNamesByObjectUniversalIdentifier = new Map<string, Set<string>>();

  for (const fieldMetadata of allFields) {
    const takenNames =
      takenNamesByObjectUniversalIdentifier.get(
        fieldMetadata.objectMetadataUniversalIdentifier,
      ) ?? new Set<string>();

    takenNames.add(fieldMetadata.name);
    takenNamesByObjectUniversalIdentifier.set(
      fieldMetadata.objectMetadataUniversalIdentifier,
      takenNames,
    );
  }

  return CALL_RELATION_FIELD_DEFINITIONS.flatMap((definition) =>
    allFields
      .filter(
        (fieldMetadata) =>
          fieldMetadata.objectMetadataUniversalIdentifier ===
            definition.objectUniversalIdentifier &&
          fieldMetadata.universalIdentifier !==
            definition.universalIdentifier &&
          fieldMetadata.name === definition.name,
      )
      .map((fieldMetadata) => ({
        ...fieldMetadata,
        name: findAvailableNameOrThrow({
          baseName: definition.name,
          takenNames:
            takenNamesByObjectUniversalIdentifier.get(
              definition.objectUniversalIdentifier,
            ) ?? new Set<string>(),
          shouldReserveJoinColumnName: hasJoinColumn(fieldMetadata),
        }),
        label: `${fieldMetadata.label} (Old)`,
        isLabelSyncedWithName: false,
        updatedAt: now,
      })),
  );
};
