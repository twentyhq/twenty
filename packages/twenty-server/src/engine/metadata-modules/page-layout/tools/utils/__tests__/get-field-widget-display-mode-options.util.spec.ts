import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { getFieldWidgetDisplayModeOptions } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-display-mode-options.util';

const COMPANY_OBJECT_ID = '20202020-0000-4000-8000-000000000003';
const OPPORTUNITY_OBJECT_ID = '20202020-0000-4000-8000-000000000004';
const WORKSPACE_MEMBER_OBJECT_ID = '20202020-0000-4000-8000-000000000005';
const PERSON_OBJECT_ID = '20202020-0000-4000-8000-000000000006';
const EMPLOYMENT_OBJECT_ID = '20202020-0000-4000-8000-000000000007';
const TASK_OBJECT_ID = '20202020-0000-4000-8000-000000000008';
const TASK_TARGET_OBJECT_ID = '20202020-0000-4000-8000-000000000009';
const COMPANY_OPPORTUNITIES_FIELD_ID = '20202020-0000-4000-8000-000000000011';
const COMPANY_ACCOUNT_OWNER_FIELD_ID = '20202020-0000-4000-8000-000000000012';
const COMPANY_NAME_FIELD_ID = '20202020-0000-4000-8000-000000000013';
const OPPORTUNITY_COMPANY_FIELD_ID = '20202020-0000-4000-8000-000000000014';
const WORKSPACE_MEMBER_ACCOUNT_OWNER_FOR_COMPANIES_FIELD_ID =
  '20202020-0000-4000-8000-000000000015';
const COMPANY_EMPLOYMENTS_FIELD_ID = '20202020-0000-4000-8000-000000000016';
const EMPLOYMENT_COMPANY_FIELD_ID = '20202020-0000-4000-8000-000000000017';
const EMPLOYMENT_PERSON_FIELD_ID = '20202020-0000-4000-8000-000000000018';
const TASK_TASK_TARGETS_FIELD_ID = '20202020-0000-4000-8000-000000000019';
const TASK_TARGET_TASK_FIELD_ID = '20202020-0000-4000-8000-000000000020';
const TASK_TARGET_TARGET_COMPANY_FIELD_ID =
  '20202020-0000-4000-8000-000000000021';
const MISSING_FIELD_ID = '20202020-0000-4000-8000-000000000022';
const TARGET_MORPH_ID = '20202020-0000-4000-8000-000000000031';

const companyOpportunitiesFlatFieldMetadata = getFlatFieldMetadataMock({
  id: COMPANY_OPPORTUNITIES_FIELD_ID,
  universalIdentifier: COMPANY_OPPORTUNITIES_FIELD_ID,
  objectMetadataId: COMPANY_OBJECT_ID,
  type: FieldMetadataType.RELATION,
  name: 'opportunities',
  relationTargetObjectMetadataId: OPPORTUNITY_OBJECT_ID,
  relationTargetFieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
  settings: { relationType: RelationType.ONE_TO_MANY },
});

const flatFieldMetadatas = [
  companyOpportunitiesFlatFieldMetadata,
  getFlatFieldMetadataMock({
    id: COMPANY_ACCOUNT_OWNER_FIELD_ID,
    universalIdentifier: COMPANY_ACCOUNT_OWNER_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'accountOwner',
    relationTargetObjectMetadataId: WORKSPACE_MEMBER_OBJECT_ID,
    relationTargetFieldMetadataId:
      WORKSPACE_MEMBER_ACCOUNT_OWNER_FOR_COMPANIES_FIELD_ID,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'accountOwnerId',
    },
  }),
  getFlatFieldMetadataMock({
    id: COMPANY_NAME_FIELD_ID,
    universalIdentifier: COMPANY_NAME_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    type: FieldMetadataType.TEXT,
    name: 'name',
  }),
  getFlatFieldMetadataMock({
    id: COMPANY_EMPLOYMENTS_FIELD_ID,
    universalIdentifier: COMPANY_EMPLOYMENTS_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'employments',
    relationTargetObjectMetadataId: EMPLOYMENT_OBJECT_ID,
    relationTargetFieldMetadataId: EMPLOYMENT_COMPANY_FIELD_ID,
    settings: {
      relationType: RelationType.ONE_TO_MANY,
      junctionTargetFieldId: EMPLOYMENT_PERSON_FIELD_ID,
    },
  }),
  getFlatFieldMetadataMock({
    id: EMPLOYMENT_PERSON_FIELD_ID,
    universalIdentifier: EMPLOYMENT_PERSON_FIELD_ID,
    objectMetadataId: EMPLOYMENT_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'person',
    relationTargetObjectMetadataId: PERSON_OBJECT_ID,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'personId',
    },
  }),
  getFlatFieldMetadataMock({
    id: TASK_TASK_TARGETS_FIELD_ID,
    universalIdentifier: TASK_TASK_TARGETS_FIELD_ID,
    objectMetadataId: TASK_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'taskTargets',
    relationTargetObjectMetadataId: TASK_TARGET_OBJECT_ID,
    relationTargetFieldMetadataId: TASK_TARGET_TASK_FIELD_ID,
    settings: {
      relationType: RelationType.ONE_TO_MANY,
      junctionTargetFieldId: TASK_TARGET_TARGET_COMPANY_FIELD_ID,
    },
  }),
  getFlatFieldMetadataMock({
    id: TASK_TARGET_TARGET_COMPANY_FIELD_ID,
    universalIdentifier: TASK_TARGET_TARGET_COMPANY_FIELD_ID,
    objectMetadataId: TASK_TARGET_OBJECT_ID,
    type: FieldMetadataType.MORPH_RELATION,
    name: 'targetCompany',
    morphId: TARGET_MORPH_ID,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'targetCompanyId',
    },
  }),
];

const flatFieldMetadataMaps = flatFieldMetadatas.reduce<
  FlatEntityMaps<FlatFieldMetadata>
>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const getAvailableDisplayModes = (fieldMetadataId: string) =>
  getFieldWidgetDisplayModeOptions({ fieldMetadataId, flatFieldMetadataMaps })
    ?.availableDisplayModes;

describe('getFieldWidgetDisplayModeOptions', () => {
  it('returns undefined when the field is missing from the maps', () => {
    expect(
      getFieldWidgetDisplayModeOptions({
        fieldMetadataId: MISSING_FIELD_ID,
        flatFieldMetadataMaps,
      }),
    ).toBeUndefined();
  });

  it('returns the field and FIELD, CARD, TABLE for a one-to-many relation', () => {
    expect(
      getFieldWidgetDisplayModeOptions({
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        flatFieldMetadataMaps,
      }),
    ).toEqual({
      flatFieldMetadata: companyOpportunitiesFlatFieldMetadata,
      availableDisplayModes: [
        FieldDisplayMode.FIELD,
        FieldDisplayMode.CARD,
        FieldDisplayMode.TABLE,
      ],
    });
  });

  it('returns FIELD, CARD for a many-to-one relation', () => {
    expect(getAvailableDisplayModes(COMPANY_ACCOUNT_OWNER_FIELD_ID)).toEqual([
      FieldDisplayMode.FIELD,
      FieldDisplayMode.CARD,
    ]);
  });

  it('returns FIELD, EDITOR for a text field', () => {
    expect(getAvailableDisplayModes(COMPANY_NAME_FIELD_ID)).toEqual([
      FieldDisplayMode.FIELD,
      FieldDisplayMode.EDITOR,
    ]);
  });

  it('drops TABLE for a one-to-many junction whose target is a morph relation', () => {
    expect(getAvailableDisplayModes(TASK_TASK_TARGETS_FIELD_ID)).toEqual([
      FieldDisplayMode.FIELD,
      FieldDisplayMode.CARD,
    ]);
  });

  it('keeps TABLE for a one-to-many junction whose target is a plain relation', () => {
    expect(getAvailableDisplayModes(COMPANY_EMPLOYMENTS_FIELD_ID)).toEqual([
      FieldDisplayMode.FIELD,
      FieldDisplayMode.CARD,
      FieldDisplayMode.TABLE,
    ]);
  });
});
