import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const MAX_RENAME_ATTEMPTS = 100;

const CALL_OBJECT_UNIVERSAL_IDENTIFIERS = new Set<string>([
  STANDARD_OBJECTS.call.universalIdentifier,
  STANDARD_OBJECTS.callParticipant.universalIdentifier,
  STANDARD_OBJECTS.callTarget.universalIdentifier,
]);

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

const findAvailableNameOrThrow = ({
  baseName,
  takenNames,
}: {
  baseName: string;
  takenNames: Set<string>;
}): string => {
  for (let attempt = 0; attempt < MAX_RENAME_ATTEMPTS; attempt++) {
    const suffix = attempt === 0 ? 'Old' : `Old${attempt + 1}`;
    const candidate = `${baseName}${suffix}`;

    if (!takenNames.has(candidate)) {
      takenNames.add(candidate);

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
        !CALL_OBJECT_UNIVERSAL_IDENTIFIERS.has(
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
        }),
        label: `${fieldMetadata.label} (Old)`,
        isLabelSyncedWithName: false,
        updatedAt: now,
      })),
  );
};
