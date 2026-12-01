import { capitalize } from '@/utils/strings/capitalize';

// A record holds a relation as a plain list, so each aggregate of its connection lives under a sibling key
export const getRelationAggregateRecordKey = ({
  relationRecordKey,
  aggregateGqlFieldName,
}: {
  relationRecordKey: string;
  aggregateGqlFieldName: string;
}) => `${relationRecordKey}${capitalize(aggregateGqlFieldName)}`;
