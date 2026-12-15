import { DateFormat } from '@/localization/constants/DateFormat';
import { TimeFormat } from '@/localization/constants/TimeFormat';
import { getRecordTableFooterAggregateDisplay } from '@/object-record/record-table/record-table-footer/utils/getRecordTableFooterAggregateDisplay';
import { enUS } from 'date-fns/locale';
import { AggregateOperations } from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const employees = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
  fieldName: 'employees',
});

it.each([
  { aggregateRawValue: 0, aggregateValue: '0', isLoading: false },
  { aggregateRawValue: null, aggregateValue: '-', isLoading: false },
  { aggregateRawValue: undefined, aggregateValue: '-', isLoading: true },
])(
  'shows a loading state of $isLoading for $aggregateRawValue during a footer refresh',
  ({ aggregateRawValue, aggregateValue, isLoading }) => {
    expect(
      getRecordTableFooterAggregateDisplay({
        aggregateFieldMetadataItem: employees,
        aggregateOperation: AggregateOperations.SUM,
        aggregateRawValue,
        isQueryLoading: true,
        dateFormat: DateFormat.DAY_FIRST,
        timeFormat: TimeFormat.HOUR_24,
        localeCatalog: enUS,
        timeZone: 'UTC',
      }),
    ).toMatchObject({ aggregateValue, isLoading });
  },
);
