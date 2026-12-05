import {
  FieldMetadataType,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';
import { type ViewFilterDTO } from 'src/engine/metadata-modules/view-filter/dtos/view-filter.dto';
import { computeViewRecordGqlOperationFilter } from 'src/engine/metadata-modules/view/utils/compute-view-record-gql-operation-filter.util';

const OBJECT_ID = '20000000-0000-4000-8000-000000000000';
const GROUP_ID = '30000000-0000-4000-8000-000000000000';

const JOB_TITLE = getFlatFieldMetadataMock({
  id: '10000000-0000-4000-8000-000000000001',
  universalIdentifier: '10000000-0000-4000-8000-000000000001',
  objectMetadataId: OBJECT_ID,
  name: 'jobTitle',
  type: FieldMetadataType.TEXT,
});

const flatObjectMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: getFlatObjectMetadataMock({
    id: OBJECT_ID,
    universalIdentifier: OBJECT_ID,
    nameSingular: 'person',
    fieldIds: [JOB_TITLE.id],
  }),
  flatEntityMaps: createEmptyFlatEntityMaps(),
});

const flatFieldMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: JOB_TITLE,
  flatEntityMaps: createEmptyFlatEntityMaps(),
});

const viewFilter = (
  overrides: Pick<ViewFilterDTO, 'id' | 'value'> & Partial<ViewFilterDTO>,
) =>
  ({
    fieldMetadataId: JOB_TITLE.id,
    operand: ViewFilterOperand.CONTAINS,
    viewFilterGroupId: GROUP_ID,
    ...overrides,
  }) as ViewFilterDTO;

const compute = (logicalOperator: ViewFilterGroupLogicalOperator) =>
  computeViewRecordGqlOperationFilter({
    viewFilters: [
      viewFilter({ id: 'ceo', value: 'CEO' }),
      viewFilter({ id: 'cto', value: 'CTO' }),
    ],
    viewFilterGroups: [{ id: GROUP_ID, logicalOperator } as ViewFilterGroupDTO],
    presetFilter: null,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    filterValueDependencies: { timeZone: 'UTC' },
  });

describe('computeViewRecordGqlOperationFilter', () => {
  it('should combine grouped filters with the group operator', () => {
    expect(compute(ViewFilterGroupLogicalOperator.AND)).toEqual({
      and: [{ jobTitle: { ilike: '%CEO%' } }, { jobTitle: { ilike: '%CTO%' } }],
    });
  });

  it('should read a NOT group as OR, like the front end', () => {
    expect(compute(ViewFilterGroupLogicalOperator.NOT)).toEqual({
      or: [{ jobTitle: { ilike: '%CEO%' } }, { jobTitle: { ilike: '%CTO%' } }],
    });
  });
});
