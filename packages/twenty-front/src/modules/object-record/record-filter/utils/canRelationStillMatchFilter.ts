import { isNull } from '@sniptt/guards';
import { type UUIDFilter } from 'twenty-shared/types';
import { isDefined, isMatchingUUIDFilter } from 'twenty-shared/utils';

export const canRelationStillMatchFilter = ({
  joinColumnValue,
  relatedRecordIdFilter,
}: {
  joinColumnValue: string | null | undefined;
  relatedRecordIdFilter: UUIDFilter | undefined;
}): boolean => {
  if (isNull(joinColumnValue)) {
    return false;
  }

  if (!isDefined(joinColumnValue) || !isDefined(relatedRecordIdFilter)) {
    return true;
  }

  return isMatchingUUIDFilter({
    uuidFilter: relatedRecordIdFilter,
    value: joinColumnValue,
  });
};
