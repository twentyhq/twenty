import { buildChartDrilldownQueryParams } from '@/page-layout/widgets/graph/utils/buildChartDrilldownQueryParams';
import {
  FirstDayOfTheWeek,
  RecordFilterGroupLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { ObjectRecordGroupByDateGranularity } from '~/generated-metadata/graphql';
import { TEST_BAR_CHART_CONFIGURATION } from '~/testing/mock-data/widget-configurations';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const stageField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'stage',
});
const closeDateField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'closeDate',
});

const closeDateAfterDecemberFifteenth = {
  fieldMetadataId: closeDateField.id,
  operand: ViewFilterOperand.IS_AFTER,
  value: '2026-12-14T18:30:00Z',
};

const chartFilterWithOrRootGroup = {
  recordFilterGroups: [
    {
      id: 'root-group',
      logicalOperator: RecordFilterGroupLogicalOperator.OR,
    },
    {
      id: 'child-group',
      logicalOperator: RecordFilterGroupLogicalOperator.AND,
      parentRecordFilterGroupId: 'root-group',
    },
  ],
  recordFilters: [
    {
      id: 'stage-filter',
      fieldMetadataId: stageField.id,
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
      recordFilterGroupId: 'child-group',
    },
  ],
};

const getRecordListParams = ({
  configuration,
  primaryBucketRawValue,
}: Pick<
  Parameters<typeof buildChartDrilldownQueryParams>[0],
  'configuration'
> & { primaryBucketRawValue: string }) =>
  buildChartDrilldownQueryParams({
    objectMetadataItem: opportunity,
    configuration,
    dashboardRecordFilters: [closeDateAfterDecemberFifteenth],
    clickedData: { primaryBucketRawValue },
    timezone: 'Asia/Kolkata',
    firstDayOfTheWeek: FirstDayOfTheWeek.MONDAY,
  });

describe('buildChartDrilldownQueryParams', () => {
  it('opens the record list with the dashboard date and the clicked bar', () => {
    const params = getRecordListParams({
      configuration: {
        ...TEST_BAR_CHART_CONFIGURATION,
        primaryAxisGroupByFieldMetadataId: stageField.id,
      },
      primaryBucketRawValue: 'NEW',
    });

    expect(Object.fromEntries(params)).toEqual({
      'filterGroup[operator]': 'AND',
      'filterGroup[filters][0][field]': 'closeDate',
      'filterGroup[filters][0][op]': 'IS_AFTER',
      'filterGroup[filters][0][value]': '2026-12-14T18:30:00Z',
      'filter[stage][IS]': '["NEW"]',
      'sort[stage]': 'ASC',
    });
  });

  it('adds the dashboard date to the chart filter group', () => {
    const params = getRecordListParams({
      configuration: {
        ...TEST_BAR_CHART_CONFIGURATION,
        primaryAxisGroupByFieldMetadataId: stageField.id,
        filter: {
          recordFilterGroups: [
            {
              id: 'root-group',
              logicalOperator: RecordFilterGroupLogicalOperator.AND,
            },
          ],
          recordFilters: [
            {
              id: 'stage-filter',
              fieldMetadataId: stageField.id,
              operand: ViewFilterOperand.IS_NOT_EMPTY,
              value: '',
              recordFilterGroupId: 'root-group',
            },
          ],
        },
      },
      primaryBucketRawValue: 'NEW',
    });

    expect(Object.fromEntries(params)).toEqual({
      'filterGroup[operator]': 'AND',
      'filterGroup[filters][0][field]': 'stage',
      'filterGroup[filters][0][op]': 'IS_NOT_EMPTY',
      'filterGroup[filters][0][value]': '',
      'filterGroup[filters][1][field]': 'closeDate',
      'filterGroup[filters][1][op]': 'IS_AFTER',
      'filterGroup[filters][1][value]': '2026-12-14T18:30:00Z',
      'filter[stage][IS]': '["NEW"]',
      'sort[stage]': 'ASC',
    });
  });

  it('keeps the dashboard date when it falls inside the clicked month', () => {
    const params = getRecordListParams({
      configuration: {
        ...TEST_BAR_CHART_CONFIGURATION,
        primaryAxisGroupByFieldMetadataId: closeDateField.id,
        primaryAxisDateGranularity: ObjectRecordGroupByDateGranularity.MONTH,
      },
      primaryBucketRawValue: '2026-12-01',
    });

    expect(Object.fromEntries(params)).toEqual({
      'filterGroup[operator]': 'AND',
      'filterGroup[filters][0][field]': 'closeDate',
      'filterGroup[filters][0][op]': 'IS_AFTER',
      'filterGroup[filters][0][value]': '2026-12-14T18:30:00Z',
      'filter[closeDate][IS_AFTER]': '2026-12-01T00:00:00+05:30',
      'filter[closeDate][IS_BEFORE]': '2027-01-01T00:00:00+05:30',
      'sort[closeDate]': 'ASC',
    });
  });

  it('keeps the dashboard date next to a chart filter group it cannot join', () => {
    const params = getRecordListParams({
      configuration: {
        ...TEST_BAR_CHART_CONFIGURATION,
        primaryAxisGroupByFieldMetadataId: stageField.id,
        filter: chartFilterWithOrRootGroup,
      },
      primaryBucketRawValue: 'NEW',
    });

    expect(params.get('filterGroup[operator]')).toBe('OR');
    expect(params.get('filter[closeDate][IS_AFTER]')).toBe(
      '2026-12-14T18:30:00Z',
    );
  });

  it('keeps the stricter date when the dashboard date cannot join the chart filter group', () => {
    const getClickedMonthParams = (primaryBucketRawValue: string) =>
      getRecordListParams({
        configuration: {
          ...TEST_BAR_CHART_CONFIGURATION,
          primaryAxisGroupByFieldMetadataId: closeDateField.id,
          primaryAxisDateGranularity: ObjectRecordGroupByDateGranularity.MONTH,
          filter: chartFilterWithOrRootGroup,
        },
        primaryBucketRawValue,
      });

    const decemberParams = getClickedMonthParams('2026-12-01');
    const januaryParams = getClickedMonthParams('2027-01-01');

    expect(decemberParams.getAll('filter[closeDate][IS_AFTER]')).toEqual([
      '2026-12-14T18:30:00Z',
    ]);
    expect(decemberParams.get('filter[closeDate][IS_BEFORE]')).toBe(
      '2027-01-01T00:00:00+05:30',
    );
    expect(januaryParams.getAll('filter[closeDate][IS_AFTER]')).toEqual([
      '2027-01-01T00:00:00+05:30',
    ]);
  });
});
