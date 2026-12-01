import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatViewFilterMaps } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter-maps.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { isViewAnchoredToFieldWidgetRelation } from 'src/engine/metadata-modules/page-layout/tools/utils/is-view-anchored-to-field-widget-relation.util';

const COMPANY_OBJECT_ID = '11111111-1111-4111-8111-111111111111';
const OPPORTUNITY_OBJECT_ID = '22222222-2222-4222-8222-222222222222';
const TASK_TARGET_OBJECT_ID = '33333333-3333-4333-8333-333333333333';
const COMPANY_OPPORTUNITIES_FIELD_ID = '44444444-4444-4444-8444-444444444441';
const COMPANY_TASK_TARGETS_FIELD_ID = '44444444-4444-4444-8444-444444444442';
const OPPORTUNITY_COMPANY_FIELD_ID = '44444444-4444-4444-8444-444444444443';
const OPPORTUNITY_POINT_OF_CONTACT_FIELD_ID =
  '44444444-4444-4444-8444-444444444444';
const TASK_TASK_TARGETS_FIELD_ID = '44444444-4444-4444-8444-444444444445';
const TASK_TARGET_COMPANY_FIELD_ID = '44444444-4444-4444-8444-444444444446';
const WIDGET_VIEW_ID = '55555555-5555-4555-8555-555555555551';
const OTHER_VIEW_ID = '55555555-5555-4555-8555-555555555552';
const SELECTED_RECORD_ID = '66666666-6666-4666-8666-666666666666';

const ANCHOR_VALUE = '{"isCurrentRecordSelected":true,"selectedRecordIds":[]}';

const companyOpportunitiesFlatFieldMetadata = getFlatFieldMetadataMock({
  id: COMPANY_OPPORTUNITIES_FIELD_ID,
  universalIdentifier: COMPANY_OPPORTUNITIES_FIELD_ID,
  objectMetadataId: COMPANY_OBJECT_ID,
  type: FieldMetadataType.RELATION,
  name: 'opportunities',
  relationTargetObjectMetadataId: OPPORTUNITY_OBJECT_ID,
  relationTargetFieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
});

const companyTaskTargetsFlatFieldMetadata = getFlatFieldMetadataMock({
  id: COMPANY_TASK_TARGETS_FIELD_ID,
  universalIdentifier: COMPANY_TASK_TARGETS_FIELD_ID,
  objectMetadataId: COMPANY_OBJECT_ID,
  type: FieldMetadataType.RELATION,
  name: 'taskTargets',
  relationTargetObjectMetadataId: TASK_TARGET_OBJECT_ID,
  relationTargetFieldMetadataId: TASK_TARGET_COMPANY_FIELD_ID,
});

const buildViewFilter = ({
  id,
  viewId,
  fieldMetadataId,
  relationTargetFieldMetadataId,
  value,
}: Pick<
  FlatViewFilter,
  | 'id'
  | 'viewId'
  | 'fieldMetadataId'
  | 'relationTargetFieldMetadataId'
  | 'value'
>): FlatViewFilter => ({
  id,
  universalIdentifier: id,
  workspaceId: '77777777-7777-4777-8777-777777777777',
  applicationId: '88888888-8888-4888-8888-888888888888',
  applicationUniversalIdentifier: '88888888-8888-4888-8888-888888888888',
  viewId,
  viewUniversalIdentifier: viewId,
  fieldMetadataId,
  fieldMetadataUniversalIdentifier: fieldMetadataId,
  operand: ViewFilterOperand.IS,
  value,
  subFieldName: null,
  viewFilterGroupId: null,
  viewFilterGroupUniversalIdentifier: null,
  positionInViewFilterGroup: null,
  relationTargetFieldMetadataId,
  relationTargetFieldMetadataUniversalIdentifier: relationTargetFieldMetadataId,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
});

const buildFlatViewFilterMaps = (flatViewFilters: FlatViewFilter[]) =>
  flatViewFilters.reduce<FlatViewFilterMaps>(
    (flatViewFilterMaps, flatViewFilter) =>
      addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity: flatViewFilter,
        flatEntityMaps: flatViewFilterMaps,
      }),
    createEmptyFlatEntityMaps(),
  );

describe('isViewAnchoredToFieldWidgetRelation', () => {
  it('returns true for a direct anchor on the inverse relation field', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyOpportunitiesFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999991',
            viewId: WIDGET_VIEW_ID,
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: null,
            value: ANCHOR_VALUE,
          }),
        ]),
      }),
    ).toBe(true);
  });

  it('returns true for a direct anchor stored as an object value', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyOpportunitiesFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999991',
            viewId: WIDGET_VIEW_ID,
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: null,
            value: { isCurrentRecordSelected: true, selectedRecordIds: [] },
          }),
        ]),
      }),
    ).toBe(true);
  });

  it('returns true for a junction anchor whose relation target is the back-reference of the widget field', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyTaskTargetsFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999991',
            viewId: WIDGET_VIEW_ID,
            fieldMetadataId: TASK_TASK_TARGETS_FIELD_ID,
            relationTargetFieldMetadataId: TASK_TARGET_COMPANY_FIELD_ID,
            value: ANCHOR_VALUE,
          }),
        ]),
      }),
    ).toBe(true);
  });

  it('returns false for an anchor on another relation field', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyOpportunitiesFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999991',
            viewId: WIDGET_VIEW_ID,
            fieldMetadataId: OPPORTUNITY_POINT_OF_CONTACT_FIELD_ID,
            relationTargetFieldMetadataId: null,
            value: ANCHOR_VALUE,
          }),
        ]),
      }),
    ).toBe(false);
  });

  it('returns false for a junction anchor whose relation target is another field', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyTaskTargetsFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999991',
            viewId: WIDGET_VIEW_ID,
            fieldMetadataId: TASK_TASK_TARGETS_FIELD_ID,
            relationTargetFieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            value: ANCHOR_VALUE,
          }),
        ]),
      }),
    ).toBe(false);
  });

  it('returns false for a plain relation filter on the inverse relation field', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyOpportunitiesFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999991',
            viewId: WIDGET_VIEW_ID,
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: null,
            value: JSON.stringify({ selectedRecordIds: [SELECTED_RECORD_ID] }),
          }),
        ]),
      }),
    ).toBe(false);
  });

  it('returns false when the anchor belongs to another view', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyOpportunitiesFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999991',
            viewId: OTHER_VIEW_ID,
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: null,
            value: ANCHOR_VALUE,
          }),
          buildViewFilter({
            id: '99999999-9999-4999-8999-999999999992',
            viewId: WIDGET_VIEW_ID,
            fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: null,
            value: JSON.stringify({ selectedRecordIds: [SELECTED_RECORD_ID] }),
          }),
        ]),
      }),
    ).toBe(false);
  });

  it('returns false when the view has no filters', () => {
    expect(
      isViewAnchoredToFieldWidgetRelation({
        viewId: WIDGET_VIEW_ID,
        relationFlatFieldMetadata: companyOpportunitiesFlatFieldMetadata,
        flatViewFilterMaps: buildFlatViewFilterMaps([]),
      }),
    ).toBe(false);
  });
});
