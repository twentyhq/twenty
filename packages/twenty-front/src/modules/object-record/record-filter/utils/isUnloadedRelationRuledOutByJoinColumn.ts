import { isNull } from '@sniptt/guards';
import { type UUIDFilter } from 'twenty-shared/types';
import { isDefined, isMatchingUUIDFilter } from 'twenty-shared/utils';

export const isUnloadedRelationRuledOutByJoinColumn = ({
  joinColumnValue,
  relatedRecordIdFilter,
}: {
  joinColumnValue: string | null | undefined;
  relatedRecordIdFilter: UUIDFilter | undefined;
}): boolean => {
  if (isNull(joinColumnValue)) {
    return true;
  }

  if (!isDefined(joinColumnValue) || !isDefined(relatedRecordIdFilter)) {
    return false;
  }

  return !isMatchingUUIDFilter({
    uuidFilter: relatedRecordIdFilter,
    value: joinColumnValue,
  });
};
