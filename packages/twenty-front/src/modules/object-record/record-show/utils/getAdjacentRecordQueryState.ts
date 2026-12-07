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
    shouldWrap: !neighbor.loading && !isDefined(neighbor.records[0]),
  };
};
