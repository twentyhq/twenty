import { ViewFilterOperand } from 'twenty-shared/types';
import { isWidgetCurrentRecordFilter } from 'src/engine/metadata-modules/page-layout/tools/utils/is-widget-current-record-filter.util';

const currentRecord = { isCurrentRecordSelected: true, selectedRecordIds: [] };
const filter = {
  deletedAt: null,
  fieldMetadataId: 'company',
  relationTargetFieldMetadataId: null,
  operand: ViewFilterOperand.IS,
  value: currentRecord,
  viewFilterGroupId: null,
};

const sourceField = {
  relationTargetObjectMetadataId: 'person',
  relationTargetFieldMetadataId: 'company',
};

const nestedFilter = {
  ...filter,
  fieldMetadataId: 'pointOfContact',
  relationTargetFieldMetadataId: 'company',
};
const nestedWidget = {
  sourceField,
  path: {
    targetObjectMetadataId: 'opportunity',
    inverseFieldMetadataId: 'pointOfContact',
    relationTargetFieldMetadataId: 'company',
  },
  nestedFieldMetadataId: 'opportunities',
  viewObjectMetadataId: 'opportunity',
};

describe('isWidgetCurrentRecordFilter', () => {
  it('checks both relation fields and the object of a nested view', () => {
    expect(
      isWidgetCurrentRecordFilter({ ...nestedWidget, filter: nestedFilter }),
    ).toBe(true);
    expect(
      isWidgetCurrentRecordFilter({
        ...nestedWidget,
        filter: { ...nestedFilter, fieldMetadataId: 'anotherPersonRelation' },
      }),
    ).toBe(false);
    expect(
      isWidgetCurrentRecordFilter({
        ...nestedWidget,
        viewObjectMetadataId: 'person',
        filter: nestedFilter,
      }),
    ).toBe(false);
  });

  it('scopes a many-to-one first hop to the intermediate record', () => {
    expect(
      isWidgetCurrentRecordFilter({
        ...nestedWidget,
        path: { ...nestedWidget.path, relationTargetFieldMetadataId: null },
        filter: { ...nestedFilter, relationTargetFieldMetadataId: null },
      }),
    ).toBe(true);
  });

  it('accepts a view of the junction target or the junction records themselves', () => {
    const junctionWidget = { sourceField, path: nestedWidget.path };
    expect(
      isWidgetCurrentRecordFilter({
        ...junctionWidget,
        viewObjectMetadataId: 'opportunity',
        filter: nestedFilter,
      }),
    ).toBe(true);
    expect(
      isWidgetCurrentRecordFilter({
        ...junctionWidget,
        viewObjectMetadataId: 'person',
        filter,
      }),
    ).toBe(true);
  });

  it('recognizes the saved morph head or the physical inverse of the configured relation', () => {
    const widget = {
      sourceField,
      path: {
        ...nestedWidget.path,
        relationTargetFieldMetadataId: 'morphHead',
      },
      viewObjectMetadataId: 'opportunity',
    };
    for (const id of ['morphHead', 'company', 'unrelated']) {
      expect(
        isWidgetCurrentRecordFilter({
          ...widget,
          filter: { ...nestedFilter, relationTargetFieldMetadataId: id },
        }),
      ).toBe(id !== 'unrelated');
    }
  });

  it.each([
    { operand: ViewFilterOperand.IS_NOT },
    { viewFilterGroupId: 'optional-group' },
    { fieldMetadataId: 'another-relation' },
    { relationTargetFieldMetadataId: 'different-source' },
    { deletedAt: '2026-01-01T00:00:00.000Z' },
    { value: { ...currentRecord, selectedRecordIds: ['another-record'] } },
    { value: { ...currentRecord, isCurrentWorkspaceMemberSelected: true } },
  ])('rejects a filter that can match other records (%j)', (change) => {
    expect(
      isWidgetCurrentRecordFilter({
        filter: { ...filter, ...change },
        sourceField,
        path: {
          targetObjectMetadataId: 'person',
          inverseFieldMetadataId: 'company',
          relationTargetFieldMetadataId: null,
        },
        viewObjectMetadataId: 'person',
      }),
    ).toBe(false);
  });
});
