import { isDefined } from 'twenty-shared/utils';

export const getAdjacentRecordQueryState = ({
  isCurrentRecordLoading,
  isAdjacentQuerySkipped,
  neighbor,
}: {
  isCurrentRecordLoading: boolean;
  isAdjacentQuerySkipped: boolean;
  neighbor: {
    records: { id: string }[];
    totalCount?: number;
    loading: boolean;
    error?: Error;
  };
}) => {
  if (isAdjacentQuerySkipped || isDefined(neighbor.error)) {
    return {
      isLoading: isCurrentRecordLoading,
      adjacentRecordId: undefined,
      shouldWrap: false,
    };
  }

  return {
    isLoading: neighbor.loading,
    adjacentRecordId: neighbor.records[0]?.id,
    shouldWrap: !neighbor.loading && neighbor.totalCount === 0,
  };
};
