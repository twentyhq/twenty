import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { recomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-page-layout-filters-on-flat-field-metadata-options-update.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';

const FILTER_ID = '11111111-1111-4111-8111-111111111111';

const fromFlatFieldMetadata = getFlatFieldMetadataMock({
  id: '22222222-2222-4222-8222-222222222222',
  universalIdentifier: '22222222-2222-4222-8222-222222222222',
  objectMetadataId: '33333333-3333-4333-8333-333333333333',
  type: FieldMetadataType.SELECT,
  options: [
    {
      id: '44444444-4444-4444-8444-444444444444',
      color: 'blue',
      label: 'Gold',
      position: 0,
      value: 'GOLD',
    },
    {
      id: '55555555-5555-4555-8555-555555555555',
      color: 'gray',
      label: 'Silver',
      position: 1,
      value: 'SILVER',
    },
  ],
}) as FlatFieldMetadata<FieldMetadataType.SELECT>;

const [GOLD, SILVER] = fromFlatFieldMetadata.options;

const buildFilter = (
  overrides: Partial<FlatPageLayoutFilter>,
): FlatPageLayoutFilter => ({
  id: FILTER_ID,
  universalIdentifier: FILTER_ID,
  workspaceId: '66666666-6666-4666-8666-666666666666',
  applicationId: '77777777-7777-4777-8777-777777777777',
  applicationUniversalIdentifier: '77777777-7777-4777-8777-777777777777',
  pageLayoutId: '88888888-8888-4888-8888-888888888888',
  pageLayoutUniversalIdentifier: '88888888-8888-4888-8888-888888888888',
  label: 'Tier',
  icon: null,
  position: 0,
  type: 'SELECT',
  fieldMetadataId: fromFlatFieldMetadata.id,
  fieldMetadataUniversalIdentifier: fromFlatFieldMetadata.universalIdentifier,
  defaultValue: null,
  overrides: null,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  ...overrides,
});

const recompute = ({
  flatPageLayoutFilter,
  toOptions,
}: {
  flatPageLayoutFilter: FlatPageLayoutFilter;
  toOptions: FlatFieldMetadata<FieldMetadataType.SELECT>['options'];
}) =>
  recomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdate({
    fromFlatFieldMetadata,
    fromOptions: fromFlatFieldMetadata.options,
    toOptions,
    flatPageLayoutFilterMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatPageLayoutFilter,
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
  });

const withDefault = (value: string[]) =>
  buildFilter({
    defaultValue: {
      operand: ViewFilterOperand.IS,
      value: JSON.stringify(value),
    },
  });

describe('recomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdate', () => {
  it('renames options and keeps "No value" in the default value', () => {
    const filter = withDefault(['', 'GOLD', 'SILVER']);

    expect(
      recompute({
        flatPageLayoutFilter: filter,
        toOptions: [{ ...GOLD, value: 'PLATINUM' }],
      }),
    ).toEqual([
      {
        ...filter,
        defaultValue: {
          operand: ViewFilterOperand.IS,
          value: JSON.stringify(['', 'PLATINUM']),
        },
      },
    ]);
  });

  it('clears the default value when none of its options is left', () => {
    const filter = withDefault(['SILVER']);

    expect(
      recompute({ flatPageLayoutFilter: filter, toOptions: [GOLD] }),
    ).toEqual([{ ...filter, defaultValue: null }]);
  });

  it('leaves a default value whose options did not change', () => {
    expect(
      recompute({
        flatPageLayoutFilter: withDefault(['GOLD']),
        toOptions: [GOLD],
      }),
    ).toEqual([]);
  });

  it('leaves filters on other fields', () => {
    const filter = buildFilter({
      fieldMetadataId: '99999999-9999-4999-8999-999999999999',
      defaultValue: {
        operand: ViewFilterOperand.IS,
        value: JSON.stringify(['SILVER']),
      },
    });

    expect(
      recompute({
        flatPageLayoutFilter: filter,
        toOptions: [GOLD, { ...SILVER, value: 'STEEL' }],
      }),
    ).toEqual([]);
  });
});
