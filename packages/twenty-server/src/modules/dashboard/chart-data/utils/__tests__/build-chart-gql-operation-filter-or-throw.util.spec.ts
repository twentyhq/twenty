import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { ChartDataException } from 'src/modules/dashboard/chart-data/exceptions/chart-data.exception';
import { buildChartGqlOperationFilterOrThrow } from 'src/modules/dashboard/chart-data/utils/build-chart-gql-operation-filter-or-throw.util';

const assigneeField = getFlatFieldMetadataMock({
  id: 'assignee-field-id',
  name: 'assignee',
  type: FieldMetadataType.RELATION,
  universalIdentifier: 'assignee-universal-id',
  objectMetadataId: 'task-object-id',
  relationTargetObjectMetadataId: 'workspace-member-object-id',
});

const flatFieldMetadataMaps = addAllFlatEntitiesToFlatEntityMaps({
  flatEntities: [assigneeField],
  flatEntityMaps: createEmptyFlatEntityMaps(),
});

const flatObjectMetadataMaps = createEmptyFlatEntityMaps();

const buildFilter = ({
  operand,
  value,
  currentWorkspaceMemberId,
}: {
  operand: ViewFilterOperand;
  value: object | string;
  currentWorkspaceMemberId?: string;
}) =>
  buildChartGqlOperationFilterOrThrow({
    chartFilter: undefined,
    pageFilterRecordFilters: [
      {
        fieldMetadataId: assigneeField.id,
        operand,
        value: typeof value === 'string' ? value : JSON.stringify(value),
      },
    ],
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    userTimezone: 'UTC',
    currentWorkspaceMemberId,
  });

const ME = { isCurrentWorkspaceMemberSelected: true, selectedRecordIds: [] };

describe('buildChartGqlOperationFilterOrThrow', () => {
  it('resolves "Me" to the viewer member', () => {
    expect(
      buildFilter({
        operand: ViewFilterOperand.IS,
        value: ME,
        currentWorkspaceMemberId: 'member-id',
      }),
    ).toEqual({ assigneeId: { in: ['member-id'] } });
  });

  it('matches no record for "is Me" without a viewer member', () => {
    expect(buildFilter({ operand: ViewFilterOperand.IS, value: ME })).toEqual({
      id: { is: 'NULL' },
    });
  });

  it('applies no filter for "is not Me" without a viewer member', () => {
    expect(
      buildFilter({ operand: ViewFilterOperand.IS_NOT, value: ME }),
    ).toEqual({});
  });

  it('matches records without a related record for "is empty"', () => {
    expect(
      buildFilter({ operand: ViewFilterOperand.IS_EMPTY, value: '' }),
    ).toEqual({ assigneeId: { is: 'NULL' } });
  });

  it('throws when a filter compiles to nothing for another reason', () => {
    expect(() =>
      buildFilter({
        operand: ViewFilterOperand.IS,
        value: { selectedRecordIds: [] },
      }),
    ).toThrow(ChartDataException);
  });
});
