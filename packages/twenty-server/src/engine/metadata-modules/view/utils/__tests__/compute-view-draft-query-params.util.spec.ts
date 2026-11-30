import {
  FieldMetadataType,
  OrderByDirection,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewPresetFilter,
  ViewSortDirection,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { computeViewDraftQueryParams } from 'src/engine/metadata-modules/view/utils/compute-view-draft-query-params.util';

const nameField = getFlatFieldMetadataMock({
  id: 'name-field-id',
  universalIdentifier: 'name-field',
  objectMetadataId: 'company-object-id',
  type: FieldMetadataType.TEXT,
  name: 'name',
});

const cityField = getFlatFieldMetadataMock({
  id: 'city-field-id',
  universalIdentifier: 'city-field',
  objectMetadataId: 'company-object-id',
  type: FieldMetadataType.TEXT,
  name: 'city',
});

const flatFieldMetadataMaps = [nameField, cityField].reduce<
  FlatEntityMaps<FlatFieldMetadata>
>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const computeQueryParams = (
  viewDraft: Parameters<typeof computeViewDraftQueryParams>[0]['viewDraft'],
) =>
  computeViewDraftQueryParams({
    viewDraft,
    flatObjectMetadata: {
      fieldIds: [nameField.id, cityField.id],
      isRemote: false,
    },
    flatFieldMetadataMaps,
    flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
    filterValueDependencies: { timeZone: 'UTC' },
  });

describe('computeViewDraftQueryParams', () => {
  it('matches every record and keeps the default order for an empty draft', () => {
    expect(computeQueryParams({})).toEqual({ filter: {}, orderBy: [] });
  });

  it('combines filters through their groups and orders by the sorts', () => {
    const { filter, orderBy } = computeQueryParams({
      viewFilterGroups: [
        { id: 'group', logicalOperator: ViewFilterGroupLogicalOperator.OR },
      ],
      viewFilters: [
        {
          id: 'name-filter',
          fieldMetadataId: nameField.id,
          operand: ViewFilterOperand.CONTAINS,
          value: 'Acme',
          viewFilterGroupId: 'group',
        },
        {
          id: 'city-filter',
          fieldMetadataId: cityField.id,
          operand: ViewFilterOperand.CONTAINS,
          value: 'Paris',
          viewFilterGroupId: 'group',
        },
        {
          id: 'deleted-field-filter',
          fieldMetadataId: 'deleted-field-id',
          operand: ViewFilterOperand.CONTAINS,
          value: 'ignored',
        },
      ],
      viewSorts: [
        { fieldMetadataId: nameField.id, direction: ViewSortDirection.DESC },
      ],
    });

    expect(filter).toEqual({
      or: [{ name: { ilike: '%Acme%' } }, { city: { ilike: '%Paris%' } }],
    });
    expect(orderBy).toEqual([{ name: OrderByDirection.DescNullsLast }]);
  });

  it('applies the preset filter', () => {
    expect(
      computeQueryParams({ presetFilter: ViewPresetFilter.INBOX_OPEN }).filter,
    ).not.toEqual({});
  });
});
