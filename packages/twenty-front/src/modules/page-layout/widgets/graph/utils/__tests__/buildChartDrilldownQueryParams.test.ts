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

const closeDateAfterDecemberFirst = {
  fieldMetadataId: closeDateField.id,
  operand: ViewFilterOperand.IS_AFTER,
  value: '2026-11-30T18:30:00Z',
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
    dashboardRecordFilters: [closeDateAfterDecemberFirst],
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

    expect(params.get('filter[closeDate][IS_AFTER]')).toBe(
      '2026-11-30T18:30:00Z',
    );
    expect(params.get('filter[stage][IS]')).toContain('NEW');
  });

  it('keeps the dashboard date when the chart filter is a filter group', () => {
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

    expect(params.get('filterGroup[filters][0][field]')).toBe('stage');
    expect(params.get('filter[closeDate][IS_AFTER]')).toBe(
      '2026-11-30T18:30:00Z',
    );
  });

  it('opens the clicked month when it starts after the dashboard date', () => {
    const params = getRecordListParams({
      configuration: {
        ...TEST_BAR_CHART_CONFIGURATION,
        primaryAxisGroupByFieldMetadataId: closeDateField.id,
        primaryAxisDateGranularity: ObjectRecordGroupByDateGranularity.MONTH,
      },
      primaryBucketRawValue: '2027-02-01T00:00:00+05:30',
    });

    expect(Object.fromEntries(params)).toEqual({
      'filter[closeDate][IS_AFTER]': '2027-01-01T00:00:00+05:30',
      'filter[closeDate][IS_BEFORE]': '2027-02-01T00:00:00+05:30',
      'sort[closeDate]': 'ASC',
    });
  });
});
