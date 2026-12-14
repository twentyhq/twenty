import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadataOption } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { getPageLayoutFiltersToUpdateForFieldMetadataOptionChanges } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata-option/utils/get-page-layout-filters-to-update-for-field-metadata-option-changes.util';

const FIELD_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_FIELD_ID = '33333333-3333-4333-8333-333333333333';
const OBJECT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const FILTER_ID = '11111111-1111-4111-8111-111111111111';
const APPLICATION_ID = '77777777-7777-4777-8777-777777777777';
const NOW = '2026-01-01T00:00:00.000Z';

const buildOption = ({
  universalIdentifier,
  value,
  fieldMetadataUniversalIdentifier = FIELD_ID,
}: {
  universalIdentifier: string;
  value: string;
  fieldMetadataUniversalIdentifier?: string;
}): FlatFieldMetadataOption => ({
  id: universalIdentifier,
  workspaceId: '66666666-6666-4666-8666-666666666666',
  universalIdentifier,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  fieldMetadataId: fieldMetadataUniversalIdentifier,
  fieldMetadataUniversalIdentifier,
  value,
  label: value,
  color: 'blue',
  description: null,
  position: 0,
  isActive: true,
  overrides: null,
  createdAt: NOW,
  updatedAt: NOW,
});

const GOLD = buildOption({
  universalIdentifier: '44444444-4444-4444-8444-444444444444',
  value: 'GOLD',
});
const SILVER = buildOption({
  universalIdentifier: '55555555-5555-4555-8555-555555555555',
  value: 'SILVER',
});

const buildFilter = (defaultValue: string[] | null): FlatPageLayoutFilter => ({
  id: FILTER_ID,
  universalIdentifier: FILTER_ID,
  workspaceId: '66666666-6666-4666-8666-666666666666',
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  pageLayoutId: '88888888-8888-4888-8888-888888888888',
  pageLayoutUniversalIdentifier: '88888888-8888-4888-8888-888888888888',
  label: 'Tier',
  icon: null,
  position: 0,
  type: 'SELECT',
  fieldMetadataId: FIELD_ID,
  fieldMetadataUniversalIdentifier: FIELD_ID,
  targetObjectMetadataId: null,
  targetObjectMetadataUniversalIdentifier: null,
  defaultValue: isDefined(defaultValue)
    ? { operand: ViewFilterOperand.IS, value: JSON.stringify(defaultValue) }
    : null,
  overrides: null,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
});

const getFiltersToUpdate = ({
  flatPageLayoutFilter,
  optionsToUpdate = [],
  optionsToDelete = [],
  extraOperations = {},
}: {
  flatPageLayoutFilter: FlatPageLayoutFilter;
  optionsToUpdate?: FlatFieldMetadataOption[];
  optionsToDelete?: FlatFieldMetadataOption[];
  extraOperations?: AllFlatEntityOperationRecordByMetadataName;
}) =>
  getPageLayoutFiltersToUpdateForFieldMetadataOptionChanges({
    fieldMetadataUniversalIdentifier: FIELD_ID,
    allFlatEntityOperationRecordByMetadataName: {
      fieldMetadataOption: {
        flatEntityToCreate: {},
        flatEntityToUpdate: Object.fromEntries(
          optionsToUpdate.map((option) => [option.universalIdentifier, option]),
        ),
        flatEntityToDelete: Object.fromEntries(
          optionsToDelete.map((option) => [option.universalIdentifier, option]),
        ),
      },
      ...extraOperations,
    },
    relatedFlatEntityMaps: {
      flatFieldMetadataOptionMaps: [GOLD, SILVER].reduce(
        (flatEntityMaps, flatEntity) =>
          addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
        createEmptyFlatEntityMaps(),
      ),
      flatPageLayoutFilterMaps: addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity: flatPageLayoutFilter,
        flatEntityMaps: createEmptyFlatEntityMaps(),
      }),
    },
  });

const getDefaultValues = (filters: { defaultValue: unknown }[]) =>
  filters.map(({ defaultValue }) => defaultValue);

describe('getPageLayoutFiltersToUpdateForFieldMetadataOptionChanges', () => {
  it('follows a renamed option', () => {
    expect(
      getDefaultValues(
        getFiltersToUpdate({
          flatPageLayoutFilter: buildFilter(['GOLD', 'SILVER']),
          optionsToUpdate: [{ ...GOLD, value: 'PLATINUM' }],
        }),
      ),
    ).toEqual([
      { operand: ViewFilterOperand.IS, value: '["PLATINUM","SILVER"]' },
    ]);
  });

  it('drops a deleted option and keeps "No value"', () => {
    expect(
      getDefaultValues(
        getFiltersToUpdate({
          flatPageLayoutFilter: buildFilter(['', 'GOLD', 'SILVER']),
          optionsToDelete: [GOLD],
        }),
      ),
    ).toEqual([{ operand: ViewFilterOperand.IS, value: '["","SILVER"]' }]);
  });

  it('applies every option change of the field at once', () => {
    expect(
      getDefaultValues(
        getFiltersToUpdate({
          flatPageLayoutFilter: buildFilter(['GOLD', 'SILVER']),
          optionsToUpdate: [{ ...SILVER, value: 'BRONZE' }],
          optionsToDelete: [GOLD],
        }),
      ),
    ).toEqual([{ operand: ViewFilterOperand.IS, value: '["BRONZE"]' }]);
  });

  it('clears the default when none of its options is left', () => {
    expect(
      getDefaultValues(
        getFiltersToUpdate({
          flatPageLayoutFilter: buildFilter(['GOLD']),
          optionsToDelete: [GOLD],
        }),
      ),
    ).toEqual([null]);
  });

  it('leaves the filter alone when its options are unchanged', () => {
    expect(
      getFiltersToUpdate({
        flatPageLayoutFilter: buildFilter(['SILVER']),
        optionsToUpdate: [{ ...GOLD, label: 'Golden' }],
        optionsToDelete: [
          buildOption({
            universalIdentifier: '99999999-9999-4999-8999-999999999999',
            value: 'GOLD',
            fieldMetadataUniversalIdentifier: OTHER_FIELD_ID,
          }),
        ],
      }),
    ).toEqual([]);
  });

  it('leaves a filter without a default alone', () => {
    expect(
      getFiltersToUpdate({
        flatPageLayoutFilter: buildFilter(null),
        optionsToDelete: [GOLD],
      }),
    ).toEqual([]);
  });

  it('leaves the filters of a field being deleted to the database cascade', () => {
    expect(
      getFiltersToUpdate({
        flatPageLayoutFilter: buildFilter(['GOLD']),
        optionsToDelete: [GOLD],
        extraOperations: {
          fieldMetadata: {
            flatEntityToCreate: {},
            flatEntityToUpdate: {},
            flatEntityToDelete: {
              [FIELD_ID]: getFlatFieldMetadataMock({
                universalIdentifier: FIELD_ID,
                objectMetadataId: OBJECT_ID,
                type: FieldMetadataType.SELECT,
              }),
            },
          },
        },
      }),
    ).toEqual([]);
  });
});
