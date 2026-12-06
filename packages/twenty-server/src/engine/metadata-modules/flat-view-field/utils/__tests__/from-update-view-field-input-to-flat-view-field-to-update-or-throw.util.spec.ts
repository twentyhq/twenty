import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { fromUpdateViewFieldInputToFlatViewFieldToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-field/utils/from-update-view-field-input-to-flat-view-field-to-update-or-throw.util';
import { type UpdateViewFieldInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/update-view-field.input';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-aaaa-4aaa-8aaa-000000000001';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-bbbb-4bbb-8bbb-000000000002';
const VIEW_FIELD_ID = '20202020-cccc-4ccc-8ccc-000000000003';

const DEVICE_IS_MOBILE = buildDeviceConditionalEvaluationNode('MOBILE');

const buildViewField = (overrides: Partial<FlatViewField>): FlatViewField => ({
  id: VIEW_FIELD_ID,
  universalIdentifier: VIEW_FIELD_ID,
  applicationId: 'application-id',
  applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  fieldMetadataId: 'field-metadata-id',
  fieldMetadataUniversalIdentifier: 'field-metadata-universal-identifier',
  viewId: 'view-id',
  viewUniversalIdentifier: 'view-universal-identifier',
  viewFieldGroupId: null,
  viewFieldGroupUniversalIdentifier: null,
  isVisible: true,
  size: 150,
  position: 0,
  aggregateOperation: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  relationScope: null,
  universalRelationScope: null,
  label: null,
  conditionalAvailability: null,
  isActive: true,
  isSystemSideEffect: false,
  isCanonical: true,
  overrides: null,
  universalOverrides: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  ...overrides,
});

const updateViewField = ({
  existingViewField,
  update,
}: {
  existingViewField: FlatViewField;
  update: UpdateViewFieldInput['update'];
}) =>
  fromUpdateViewFieldInputToFlatViewFieldToUpdateOrThrow({
    updateViewFieldInput: { id: VIEW_FIELD_ID, update },
    flatViewFieldMaps: {
      byUniversalIdentifier: { [VIEW_FIELD_ID]: existingViewField },
      universalIdentifierById: { [VIEW_FIELD_ID]: VIEW_FIELD_ID },
      universalIdentifiersByApplicationId: {},
    },
    flatViewFieldGroupMaps: createEmptyFlatEntityMaps(),
    flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
    callerApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  });

describe('fromUpdateViewFieldInputToFlatViewFieldToUpdateOrThrow', () => {
  describe('conditionalAvailability', () => {
    it('stores the tree on a view field the workspace owns', () => {
      const updatedViewField = updateViewField({
        existingViewField: buildViewField({
          applicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
        }),
        update: { conditionalAvailability: DEVICE_IS_MOBILE },
      });

      expect(updatedViewField.conditionalAvailability).toEqual(
        DEVICE_IS_MOBILE,
      );
      expect(updatedViewField.universalOverrides).toBeNull();
    });

    it('clears the stored tree when the update sends null', () => {
      const updatedViewField = updateViewField({
        existingViewField: buildViewField({
          applicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          conditionalAvailability: DEVICE_IS_MOBILE,
        }),
        update: { conditionalAvailability: null },
      });

      expect(updatedViewField.conditionalAvailability).toBeNull();
    });

    it('keeps the stored tree when the update leaves it out', () => {
      const updatedViewField = updateViewField({
        existingViewField: buildViewField({
          applicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          conditionalAvailability: DEVICE_IS_MOBILE,
        }),
        update: { isVisible: false },
      });

      expect(updatedViewField.isVisible).toBe(false);
      expect(updatedViewField.conditionalAvailability).toEqual(
        DEVICE_IS_MOBILE,
      );
    });

    it('stores the tree of a view field another application owns as a workspace override', () => {
      const updatedViewField = updateViewField({
        existingViewField: buildViewField({}),
        update: { conditionalAvailability: DEVICE_IS_MOBILE },
      });

      expect(updatedViewField.conditionalAvailability).toBeNull();
      expect(updatedViewField.universalOverrides).toEqual({
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          conditionalAvailability: DEVICE_IS_MOBILE,
        },
      });
    });
  });
});
