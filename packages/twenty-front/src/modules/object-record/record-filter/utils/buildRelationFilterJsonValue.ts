import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const buildRelationFilterJsonValue = ({
  isCurrentWorkspaceMemberSelected,
  selectedRecordIds,
}: Pick<
  RelationFilterValue,
  'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
>): string => {
  if (
    !isCurrentWorkspaceMemberSelected &&
    !isNonEmptyArray(selectedRecordIds)
  ) {
    return '';
  }

  return JSON.stringify({
    isCurrentWorkspaceMemberSelected,
    selectedRecordIds,
  });
};
