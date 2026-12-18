import {
  type FieldManifest,
  type FieldPermissionAction,
} from 'twenty-shared/application';
import {
  type FieldMetadataDefaultActor,
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';

import { fromFieldManifestToUniversalFlatFieldMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-field-manifest-to-universal-flat-field-metadata.util';

const APP_UID = '11111111-1111-1111-1111-111111111111';
const OTHER_APP_UID = '44444444-4444-4444-4444-444444444444';
const OBJECT_UID = '22222222-2222-2222-2222-222222222222';
const FIELD_UID = '33333333-3333-3333-3333-333333333333';
const NOW = '2026-05-15T10:00:00.000Z';

const buildFieldManifest = (
  overrides: Partial<FieldManifest>,
): FieldManifest & { objectUniversalIdentifier: string } =>
  ({
    universalIdentifier: FIELD_UID,
    type: FieldMetadataType.TEXT,
    name: 'demo',
    label: 'Demo',
    objectUniversalIdentifier: OBJECT_UID,
    ...overrides,
  }) as FieldManifest & { objectUniversalIdentifier: string };

describe('fromFieldManifestToUniversalFlatFieldMetadata', () => {
  describe('composite defaultValue normalization', () => {
    it('normalizes empty-name actor defaults to the canonical four-key shape', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.ACTOR,
          name: 'createdBy',
          label: 'Created by',
          defaultValue: { name: "''", source: "'MANUAL'" },
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.defaultValue).toEqual({
        context: null,
        name: null,
        source: "'MANUAL'",
        workspaceMemberId: null,
      });
    });

    it('is idempotent: re-running the converter on its own output yields the same defaultValue', () => {
      const first = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.ACTOR,
          name: 'createdBy',
          label: 'Created by',
          defaultValue: { name: "''", source: "'MANUAL'" },
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      const second = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.ACTOR,
          name: 'createdBy',
          label: 'Created by',
          defaultValue: first.defaultValue as FieldMetadataDefaultActor,
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(second.defaultValue).toEqual(first.defaultValue);
    });

    it('falls back to the generated default and normalizes it when defaultValue is omitted', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.ACTOR,
          name: 'updatedBy',
          label: 'Updated by',
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.defaultValue).toEqual({
        context: null,
        name: "'System'",
        source: "'MANUAL'",
        workspaceMemberId: null,
      });
    });

    it('leaves non-composite defaults untouched', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.TEXT,
          name: 'title',
          label: 'Title',
          defaultValue: "'todo'",
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.defaultValue).toBe("'todo'");
    });
  });

  describe('system flags', () => {
    it('never derives isSystem or isSystemSideEffect, even for reserved system field names', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.DATE_TIME,
          name: 'createdAt',
          label: 'Creation date',
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.isSystem).toBe(false);
      expect(result.isSystemSideEffect).toBe(false);
    });
  });

  describe('isUIEditable', () => {
    it('defaults to true when omitted from the manifest', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({}),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.isUIEditable).toBe(true);
    });

    it('uses the manifest value when set to false', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({ isUIEditable: false }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.isUIEditable).toBe(false);
    });

    it('uses the manifest value when set to true', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({ isUIEditable: true }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.isUIEditable).toBe(true);
    });
  });

  describe('disabledFieldPermissionActions', () => {
    it.each<[FieldPermissionAction[]]>([[[]], [['canReadFieldValue']]])(
      'keeps an explicit value %j',
      (disabledFieldPermissionActions) => {
        const result = fromFieldManifestToUniversalFlatFieldMetadata({
          fieldManifest: buildFieldManifest({
            disabledFieldPermissionActions,
          }),
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        });

        expect(result.disabledFieldPermissionActions).toEqual(
          disabledFieldPermissionActions,
        );
      },
    );

    it('is null when omitted', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({}),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.disabledFieldPermissionActions).toBeNull();
    });
  });

  describe('label sync', () => {
    it('should default isLabelSyncedWithName to false', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({}),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.isLabelSyncedWithName).toBe(false);
    });

    it('should respect an explicit isLabelSyncedWithName', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({ isLabelSyncedWithName: true }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.isLabelSyncedWithName).toBe(true);
    });
  });

  describe('options', () => {
    it.each([
      FieldMetadataType.SELECT,
      FieldMetadataType.MULTI_SELECT,
    ] as const)('defaults missing %s option colors to gray', (type) => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type,
          options: [
            { value: 'OPEN', label: 'Open', position: 0 },
            { value: 'CLOSED', label: 'Closed', color: 'red', position: 1 },
          ],
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.options).toEqual([
        { value: 'OPEN', label: 'Open', color: 'gray', position: 0 },
        { value: 'CLOSED', label: 'Closed', color: 'red', position: 1 },
      ]);
    });

    it('leaves rating options without colors', () => {
      const ratingOptions = [{ value: 'RATING_1', label: '1', position: 0 }];

      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.RATING,
          options: ratingOptions,
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.options).toEqual(ratingOptions);
    });

    it('keeps options null when the manifest has none', () => {
      const result = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({}),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

      expect(result.options).toBeNull();
    });
  });

  describe('relation onDelete', () => {
    const convertRelation = ({
      relationType = RelationType.MANY_TO_ONE,
      onDelete,
      isNullable,
      existingObjectApplicationUniversalIdentifier,
    }: {
      relationType?: RelationType;
      onDelete?: RelationOnDeleteAction;
      isNullable?: boolean;
      existingObjectApplicationUniversalIdentifier?: string;
    }) =>
      fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: buildFieldManifest({
          type: FieldMetadataType.RELATION,
          isNullable,
          relationTargetFieldMetadataUniversalIdentifier: 'target-field',
          relationTargetObjectMetadataUniversalIdentifier: 'target-object',
          universalSettings: { relationType, onDelete },
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
        existingObjectApplicationUniversalIdentifier,
      }).universalSettings;

    it('defaults to SET_NULL on an object of another application', () => {
      expect(
        convertRelation({
          existingObjectApplicationUniversalIdentifier: OTHER_APP_UID,
        }),
      ).toEqual({
        relationType: RelationType.MANY_TO_ONE,
        onDelete: RelationOnDeleteAction.SET_NULL,
      });
    });

    it('defaults to RESTRICT for a required relation on an object of another application', () => {
      expect(
        convertRelation({
          isNullable: false,
          existingObjectApplicationUniversalIdentifier: OTHER_APP_UID,
        }),
      ).toEqual({
        relationType: RelationType.MANY_TO_ONE,
        onDelete: RelationOnDeleteAction.RESTRICT,
      });
    });

    it.each([
      RelationOnDeleteAction.CASCADE,
      RelationOnDeleteAction.SET_NULL,
      RelationOnDeleteAction.RESTRICT,
      RelationOnDeleteAction.NO_ACTION,
    ])(
      'keeps an explicit %s on an object of another application',
      (onDelete) => {
        expect(
          convertRelation({
            onDelete,
            existingObjectApplicationUniversalIdentifier: OTHER_APP_UID,
          }),
        ).toEqual({ relationType: RelationType.MANY_TO_ONE, onDelete });
      },
    );

    it.each([
      { title: 'created by the manifest', objectApplication: undefined },
      { title: 'already owned by the application', objectApplication: APP_UID },
    ])('stays omitted on an object $title', ({ objectApplication }) => {
      expect(
        convertRelation({
          existingObjectApplicationUniversalIdentifier: objectApplication,
        }),
      ).toEqual({ relationType: RelationType.MANY_TO_ONE });
    });

    it('stays omitted on the one to many side', () => {
      expect(
        convertRelation({
          relationType: RelationType.ONE_TO_MANY,
          existingObjectApplicationUniversalIdentifier: OTHER_APP_UID,
        }),
      ).toEqual({ relationType: RelationType.ONE_TO_MANY });
    });
  });
});
