import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { recomputeViewFiltersOnFlatFieldMetadataOptionsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-view-filters-on-flat-field-metadata-options-update.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '88888888-8888-4888-8888-888888888888';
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
      label: 'Shortlisted',
      position: 0,
      value: 'SHORTLISTED',
    },
  ],
  viewFilterIds: [FILTER_ID],
}) as FlatFieldMetadata<FieldMetadataType.SELECT>;

const toOptions = [
  {
    ...fromFlatFieldMetadata.options![0],
    label: 'Selected',
    value: 'SELECTED',
  },
];

const buildViewFilter = ({
  operand,
  value,
  ...viewFilter
}: Pick<FlatViewFilter, 'operand' | 'value'> &
  Partial<
    Pick<
      FlatViewFilter,
      | 'fieldMetadataId'
      | 'isActive'
      | 'overrides'
      | 'relationTargetFieldMetadataId'
      | 'universalOverrides'
    >
  >): FlatViewFilter => ({
  id: FILTER_ID,
  universalIdentifier: FILTER_ID,
  workspaceId: '55555555-5555-4555-8555-555555555555',
  applicationId: '66666666-6666-4666-8666-666666666666',
  applicationUniversalIdentifier: '66666666-6666-4666-8666-666666666666',
  viewId: '77777777-7777-4777-8777-777777777777',
  viewUniversalIdentifier: '77777777-7777-4777-8777-777777777777',
  fieldMetadataId: fromFlatFieldMetadata.id,
  fieldMetadataUniversalIdentifier: fromFlatFieldMetadata.universalIdentifier,
  operand,
  value,
  subFieldName: null,
  viewFilterGroupId: null,
  viewFilterGroupUniversalIdentifier: null,
  positionInViewFilterGroup: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
  isActive: true,
  overrides: null,
  universalOverrides: null,
  ...viewFilter,
});

const recomputeForViewFilter = ({
  viewFilter,
  options = toOptions,
}: {
  viewFilter: FlatViewFilter;
  options?: typeof toOptions;
}) =>
  recomputeViewFiltersOnFlatFieldMetadataOptionsUpdate({
    fromFlatFieldMetadata,
    fromOptions: fromFlatFieldMetadata.options,
    toOptions: options,
    workspaceCustomApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    flatViewFilterMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: viewFilter,
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
  });

describe('recomputeViewFiltersOnFlatFieldMetadataOptionsUpdate', () => {
  it('updates a stringified select filter value', () => {
    const viewFilter = buildViewFilter({
      operand: ViewFilterOperand.IS,
      value: '["SHORTLISTED"]',
    });

    expect(recomputeForViewFilter({ viewFilter })).toEqual({
      flatViewFiltersToDelete: [],
      flatViewFiltersToUpdate: [{ ...viewFilter, value: ['SELECTED'] }],
    });
  });

  it('updates a filter on the field of a related record', () => {
    const viewFilter = buildViewFilter({
      fieldMetadataId: 'relation-field-id',
      relationTargetFieldMetadataId: fromFlatFieldMetadata.id,
      operand: ViewFilterOperand.IS,
      value: ['SHORTLISTED'],
    });

    expect(recomputeForViewFilter({ viewFilter })).toEqual({
      flatViewFiltersToDelete: [],
      flatViewFiltersToUpdate: [{ ...viewFilter, value: ['SELECTED'] }],
    });
  });

  it('leaves a filter whose value is not an array of options unchanged', () => {
    const viewFilter = buildViewFilter({
      operand: ViewFilterOperand.IS,
      value: 'SHORTLISTED',
    });

    expect(recomputeForViewFilter({ viewFilter })).toEqual({
      flatViewFiltersToDelete: [],
      flatViewFiltersToUpdate: [],
    });
  });

  it('leaves a value-less select filter unchanged', () => {
    const viewFilter = buildViewFilter({
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
    });

    expect(recomputeForViewFilter({ viewFilter })).toEqual({
      flatViewFiltersToDelete: [],
      flatViewFiltersToUpdate: [],
    });
  });

  it('updates the value the workspace overrides and keeps the one of the application', () => {
    const viewFilter = buildViewFilter({
      operand: ViewFilterOperand.IS,
      value: ['OTHER'],
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          value: ['SHORTLISTED'],
        },
      },
      universalOverrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          value: ['SHORTLISTED'],
        },
      },
    });

    expect(recomputeForViewFilter({ viewFilter })).toEqual({
      flatViewFiltersToDelete: [],
      flatViewFiltersToUpdate: [
        {
          ...viewFilter,
          overrides: {
            [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
              value: ['SELECTED'],
            },
          },
          universalOverrides: {
            [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
              value: ['SELECTED'],
            },
          },
        },
      ],
    });
  });

  it('deactivates the filter of an application left without any option', () => {
    const viewFilter = buildViewFilter({
      operand: ViewFilterOperand.IS,
      value: ['SHORTLISTED'],
    });

    const { flatViewFiltersToDelete, flatViewFiltersToUpdate } =
      recomputeForViewFilter({ viewFilter, options: [] });

    expect(flatViewFiltersToDelete).toEqual([]);
    expect(flatViewFiltersToUpdate).toEqual([
      expect.objectContaining({
        id: FILTER_ID,
        universalOverrides: {
          [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
            isActive: false,
          },
        },
      }),
    ]);
  });

  it('ignores a filter that was removed', () => {
    expect(
      recomputeForViewFilter({
        viewFilter: buildViewFilter({
          operand: ViewFilterOperand.IS,
          value: ['SHORTLISTED'],
          isActive: false,
        }),
      }),
    ).toEqual({ flatViewFiltersToDelete: [], flatViewFiltersToUpdate: [] });
  });
});
