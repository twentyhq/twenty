import { type RecordGqlConnectionEdgesRequired } from '@/object-record/graphql/types/RecordGqlConnectionEdgesRequired';

export type RecordCalendarGroupByResult = RecordGqlConnectionEdgesRequired & {
  groupByDimensionValues?: (string | null)[];
};
