import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { FieldMetadataType } from 'twenty-shared/types';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { COMPANY_FLAT_OBJECT_MOCK } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/company-flat-object.mock';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { FieldConditionalAvailabilityOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-conditional-availability-on-delete-side-effect-handler.service';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { buildUniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-view-field.test-util';

const EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER = 'employees';
const NAME_FIELD_UNIVERSAL_IDENTIFIER = 'name';

const buildRuleReadingField = ({
  fieldUniversalIdentifier,
  relationFieldUniversalIdentifier,
}: {
  fieldUniversalIdentifier: string;
  relationFieldUniversalIdentifier?: string;
}): ConditionalEvaluationNode => ({
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    fieldUniversalIdentifier,
    relationFieldUniversalIdentifier,
  },
  right: { type: 'LITERAL', value: 1000 },
});

const buildFlatPageLayoutTab = ({
  universalIdentifier,
  conditionalAvailability,
  pageLayoutUniversalIdentifier = 'company-record-page',
}: {
  universalIdentifier: string;
  conditionalAvailability: ConditionalEvaluationNode | null;
  pageLayoutUniversalIdentifier?: string;
}): FlatPageLayoutTab => ({
  ...buildUniversalFlatPageLayoutTab({
    universalIdentifier,
    pageLayoutUniversalIdentifier,
  }),
  id: `${universalIdentifier}-id`,
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  pageLayoutId: 'company-record-page-id',
  widgetIds: [],
  widgetUniversalIdentifiers: [],
  conditionalAvailability,
});

const buildFlatViewField = ({
  universalIdentifier,
  conditionalAvailability,
  universalOverrides = null,
}: {
  universalIdentifier: string;
  conditionalAvailability: ConditionalEvaluationNode | null;
  universalOverrides?: FlatViewField['universalOverrides'];
}): FlatViewField => ({
  ...buildUniversalFlatViewField({ universalIdentifier }),
  id: `${universalIdentifier}-id`,
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  fieldMetadataId: 'field-id',
  viewId: 'view-id',
  viewFieldGroupId: null,
  relationTargetFieldMetadataId: null,
  overrides: null,
  relationScope: null,
  conditionalAvailability,
  universalOverrides,
});

const buildSideEffects = ({
  deletedFieldUniversalIdentifier = EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
  flatPageLayoutTabs = [],
  flatViewFields = [],
  allFlatEntityOperationRecordByMetadataName = {},
}: {
  deletedFieldUniversalIdentifier?: string;
  flatPageLayoutTabs?: FlatPageLayoutTab[];
  flatViewFields?: FlatViewField[];
  allFlatEntityOperationRecordByMetadataName?: AllFlatEntityOperationRecordByMetadataName;
}) => {
  const relatedFlatEntityMaps = createEmptyAllFlatEntityMaps();

  for (const flatPageLayoutTab of flatPageLayoutTabs) {
    relatedFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier[
      flatPageLayoutTab.universalIdentifier
    ] = flatPageLayoutTab;
  }

  for (const flatViewField of flatViewFields) {
    relatedFlatEntityMaps.flatViewFieldMaps.byUniversalIdentifier[
      flatViewField.universalIdentifier
    ] = flatViewField;
  }

  return new FieldConditionalAvailabilityOnDeleteSideEffectHandlerService().buildSideEffects(
    {
      flatEntity: getFlatFieldMetadataMock({
        objectMetadataId: 'company-object-id',
        objectMetadataUniversalIdentifier:
          COMPANY_FLAT_OBJECT_MOCK.universalIdentifier,
        universalIdentifier: deletedFieldUniversalIdentifier,
        type: FieldMetadataType.NUMBER,
      }),
      allFlatEntityOperationRecordByMetadataName,
      relatedFlatEntityMaps,
      context: {
        buildOptions: {
          isSystemBuild: false,
          applicationUniversalIdentifier: 'application',
        },
        workspaceCustomApplicationUniversalIdentifier:
          'workspace-custom-application',
      },
    },
  );
};

describe('FieldConditionalAvailabilityOnDeleteSideEffectHandlerService', () => {
  it('clears the rule of a tab reading the deleted field and keeps the others', () => {
    const tabReadingDeletedField = buildFlatPageLayoutTab({
      universalIdentifier: 'tab-reading-employees',
      conditionalAvailability: buildRuleReadingField({
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    });
    const tabReadingOtherField = buildFlatPageLayoutTab({
      universalIdentifier: 'tab-reading-name',
      conditionalAvailability: buildRuleReadingField({
        fieldUniversalIdentifier: NAME_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    });

    expect(
      buildSideEffects({
        flatPageLayoutTabs: [tabReadingDeletedField, tabReadingOtherField],
      }),
    ).toEqual({
      status: 'success',
      operations: {
        pageLayoutTab: {
          flatEntityToUpdate: {
            [tabReadingDeletedField.universalIdentifier]: {
              ...tabReadingDeletedField,
              conditionalAvailability: null,
            },
          },
        },
      },
    });
  });

  it('clears the rule of a view field reading the deleted field through a relation', () => {
    const viewFieldReadingThroughRelation = buildFlatViewField({
      universalIdentifier: 'view-field-reading-company-employees',
      conditionalAvailability: buildRuleReadingField({
        relationFieldUniversalIdentifier: 'company',
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    });

    expect(
      buildSideEffects({ flatViewFields: [viewFieldReadingThroughRelation] }),
    ).toEqual({
      status: 'success',
      operations: {
        viewField: {
          flatEntityToUpdate: {
            [viewFieldReadingThroughRelation.universalIdentifier]: {
              ...viewFieldReadingThroughRelation,
              conditionalAvailability: null,
            },
          },
        },
      },
    });
  });

  it('removes an overridden rule reading the deleted field so the rule beneath applies', () => {
    const ownRule = buildRuleReadingField({
      fieldUniversalIdentifier: NAME_FIELD_UNIVERSAL_IDENTIFIER,
    });
    const viewFieldWithOverriddenRule = buildFlatViewField({
      universalIdentifier: 'view-field-with-overridden-rule',
      conditionalAvailability: ownRule,
      universalOverrides: {
        'workspace-custom-application': {
          label: 'Headcount',
          conditionalAvailability: buildRuleReadingField({
            fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
          }),
        },
      },
    });

    expect(
      buildSideEffects({ flatViewFields: [viewFieldWithOverriddenRule] }),
    ).toEqual({
      status: 'success',
      operations: {
        viewField: {
          flatEntityToUpdate: {
            [viewFieldWithOverriddenRule.universalIdentifier]: {
              ...viewFieldWithOverriddenRule,
              conditionalAvailability: ownRule,
              universalOverrides: {
                'workspace-custom-application': {
                  label: 'Headcount',
                  conditionalAvailability: undefined,
                },
              },
            },
          },
        },
      },
    });
  });

  it('clears every field deleted in the same migration in one run', () => {
    const viewFieldReadingBothDeletedFields = buildFlatViewField({
      universalIdentifier: 'view-field-reading-employees-and-name',
      conditionalAvailability: buildRuleReadingField({
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }),
      universalOverrides: {
        'workspace-custom-application': {
          conditionalAvailability: buildRuleReadingField({
            fieldUniversalIdentifier: NAME_FIELD_UNIVERSAL_IDENTIFIER,
          }),
        },
      },
    });
    const deletedNameField = getFlatFieldMetadataMock({
      objectMetadataId: 'company-object-id',
      objectMetadataUniversalIdentifier:
        COMPANY_FLAT_OBJECT_MOCK.universalIdentifier,
      universalIdentifier: NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldMetadataType.TEXT,
    });

    expect(
      buildSideEffects({
        flatViewFields: [viewFieldReadingBothDeletedFields],
        allFlatEntityOperationRecordByMetadataName: {
          fieldMetadata: {
            flatEntityToCreate: {},
            flatEntityToUpdate: {},
            flatEntityToDelete: {
              [NAME_FIELD_UNIVERSAL_IDENTIFIER]: deletedNameField,
            },
          },
        },
      }),
    ).toEqual({
      status: 'success',
      operations: {
        viewField: {
          flatEntityToUpdate: {
            [viewFieldReadingBothDeletedFields.universalIdentifier]: {
              ...viewFieldReadingBothDeletedFields,
              conditionalAvailability: null,
              universalOverrides: {
                'workspace-custom-application': {
                  conditionalAvailability: undefined,
                },
              },
            },
          },
        },
      },
    });
  });

  it('leaves a view field displaying a field deleted in the same migration alone', () => {
    const viewFieldDisplayingDeletedField = {
      ...buildFlatViewField({
        universalIdentifier: 'view-field-displaying-name',
        conditionalAvailability: buildRuleReadingField({
          fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
        }),
      }),
      fieldMetadataUniversalIdentifier: NAME_FIELD_UNIVERSAL_IDENTIFIER,
    };

    expect(
      buildSideEffects({
        flatViewFields: [viewFieldDisplayingDeletedField],
        allFlatEntityOperationRecordByMetadataName: {
          fieldMetadata: {
            flatEntityToCreate: {},
            flatEntityToUpdate: {},
            flatEntityToDelete: {
              [NAME_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
                objectMetadataId: 'company-object-id',
                objectMetadataUniversalIdentifier:
                  COMPANY_FLAT_OBJECT_MOCK.universalIdentifier,
                universalIdentifier: NAME_FIELD_UNIVERSAL_IDENTIFIER,
                type: FieldMetadataType.TEXT,
              }),
            },
          },
        },
      }),
    ).toEqual({ status: 'noop' });
  });

  it('leaves entities deleted in the same migration alone', () => {
    const tabBeingDeleted = buildFlatPageLayoutTab({
      universalIdentifier: 'tab-being-deleted',
      conditionalAvailability: buildRuleReadingField({
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    });

    expect(
      buildSideEffects({
        flatPageLayoutTabs: [tabBeingDeleted],
        allFlatEntityOperationRecordByMetadataName: {
          pageLayoutTab: {
            flatEntityToCreate: {},
            flatEntityToUpdate: {},
            flatEntityToDelete: {
              [tabBeingDeleted.universalIdentifier]: tabBeingDeleted,
            },
          },
        },
      }),
    ).toEqual({ status: 'noop' });
  });

  it('does nothing when the object of the deleted field is deleted too', () => {
    const tabReadingDeletedField = buildFlatPageLayoutTab({
      universalIdentifier: 'tab-reading-employees',
      conditionalAvailability: buildRuleReadingField({
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    });
    expect(
      buildSideEffects({
        flatPageLayoutTabs: [tabReadingDeletedField],
        allFlatEntityOperationRecordByMetadataName: {
          objectMetadata: {
            flatEntityToCreate: {},
            flatEntityToUpdate: {},
            flatEntityToDelete: {
              [COMPANY_FLAT_OBJECT_MOCK.universalIdentifier]:
                COMPANY_FLAT_OBJECT_MOCK,
            },
          },
        },
      }),
    ).toEqual({ status: 'noop' });
  });

  it('leaves a tab alone when the object owning its layout is deleted too', () => {
    const tabOnDeletedObject = buildFlatPageLayoutTab({
      universalIdentifier: 'tab-on-contract',
      pageLayoutUniversalIdentifier: 'contract-record-page',
      conditionalAvailability: buildRuleReadingField({
        relationFieldUniversalIdentifier: 'contract-company',
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    });
    const deletedContractObject = {
      ...COMPANY_FLAT_OBJECT_MOCK,
      universalIdentifier: 'contract',
      pageLayoutUniversalIdentifiers: ['contract-record-page'],
    };

    expect(
      buildSideEffects({
        flatPageLayoutTabs: [tabOnDeletedObject],
        allFlatEntityOperationRecordByMetadataName: {
          objectMetadata: {
            flatEntityToCreate: {},
            flatEntityToUpdate: {},
            flatEntityToDelete: {
              [deletedContractObject.universalIdentifier]:
                deletedContractObject,
            },
          },
        },
      }),
    ).toEqual({ status: 'noop' });
  });
});
