import {
  FieldMetadataType,
  RelationType,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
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
  settings: { relationType: RelationType.ONE_TO_MANY },
};

const opportunitiesField = getFlatFieldMetadataMock({
  id: 'opportunities',
  universalIdentifier: 'opportunities',
  objectMetadataId: 'person',
  type: FieldMetadataType.RELATION,
  relationTargetObjectMetadataId: 'opportunity',
  relationTargetFieldMetadataId: 'pointOfContact',
});
const flatFieldMetadataMaps = addAllFlatEntitiesToFlatEntityMaps({
  flatEntities: [opportunitiesField],
  flatEntityMaps: createEmptyFlatEntityMaps(),
});
const nestedFilter = {
  ...filter,
  fieldMetadataId: 'pointOfContact',
  relationTargetFieldMetadataId: 'company',
};
const nestedWidget = {
  sourceField,
  flatFieldMetadataMaps,
  nestedFieldMetadataId: opportunitiesField.id,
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
        sourceField: {
          ...sourceField,
          settings: { relationType: RelationType.MANY_TO_ONE },
        },
        filter: { ...nestedFilter, relationTargetFieldMetadataId: null },
      }),
    ).toBe(true);
  });

  it('accepts a view of the junction target or the junction records themselves', () => {
    const junctionWidget = {
      sourceField: {
        ...sourceField,
        settings: {
          ...sourceField.settings,
          junctionTargetFieldId: opportunitiesField.id,
        },
      },
      flatFieldMetadataMaps,
    };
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

  it.each([
    ['company', 'company', true],
    ['otherMember', 'morphHead', true],
    ['otherMember', 'otherMember', false],
    ['unrelated', 'company', false],
  ] as const)(
    'checks the reverse junction owner %s and saved field %s',
    (marker, savedField, expected) => {
      const owner = getFlatFieldMetadataMock({
        id: nestedFilter.fieldMetadataId,
        universalIdentifier: nestedFilter.fieldMetadataId,
        objectMetadataId: nestedWidget.viewObjectMetadataId,
        type: FieldMetadataType.RELATION,
        settings: {
          relationType: RelationType.ONE_TO_MANY,
          junctionTargetFieldId: marker,
        },
        relationTargetFieldMetadataId: opportunitiesField.id,
        relationTargetObjectMetadataId:
          sourceField.relationTargetObjectMetadataId,
      });
      const morphFields = ['company', 'morphHead', 'otherMember'].map((id) =>
        getFlatFieldMetadataMock({
          id,
          universalIdentifier: id,
          morphId: 'morphHead',
          objectMetadataId: sourceField.relationTargetObjectMetadataId,
          type: FieldMetadataType.MORPH_RELATION,
        }),
      );
      expect(
        isWidgetCurrentRecordFilter({
          sourceField,
          viewObjectMetadataId: nestedWidget.viewObjectMetadataId,
          flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
            flatEntities: [owner, ...morphFields],
            flatEntityMaps: flatFieldMetadataMaps,
          }),
          filter: {
            ...nestedFilter,
            relationTargetFieldMetadataId: savedField,
          },
        }),
      ).toBe(expected);
    },
  );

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
        flatFieldMetadataMaps,
        viewObjectMetadataId: 'person',
      }),
    ).toBe(false);
  });
});
