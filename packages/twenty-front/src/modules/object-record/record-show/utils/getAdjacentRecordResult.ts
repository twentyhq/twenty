import { type getAdjacentRecordQueryState } from '@/object-record/record-show/utils/getAdjacentRecordQueryState';

export const getAdjacentRecordResult = ({
  objectRecordId,
  queryState,
  boundaryRecordId,
  isBoundaryLoading,
}: {
  objectRecordId: string;
  queryState: ReturnType<typeof getAdjacentRecordQueryState>;
  boundaryRecordId: string | undefined;
  isBoundaryLoading: boolean;
}) => {
  if (!queryState.shouldWrap) {
    return {
      adjacentRecordId: queryState.adjacentRecordId,
      isLoading: queryState.isLoading,
    };
  }

  return {
    adjacentRecordId:
      boundaryRecordId === objectRecordId ? undefined : boundaryRecordId,
    isLoading: isBoundaryLoading,
  };
};
