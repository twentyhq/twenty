import { isDefined } from 'twenty-shared/utils';

const MAX_EDGE_COUNT = 9;

export const getAiChatApprovalStackEdgeIndexes = ({
  pendingIndexes,
  grabbedIndex,
}: {
  pendingIndexes: number[];
  grabbedIndex: number | undefined;
}) => {
  const edgeIndexes = pendingIndexes.slice(0, MAX_EDGE_COUNT);

  // Keep the held card on the back edge when it sits past the visible limit.
  if (
    isDefined(grabbedIndex) &&
    pendingIndexes.indexOf(grabbedIndex) >= MAX_EDGE_COUNT
  ) {
    edgeIndexes[edgeIndexes.length - 1] = grabbedIndex;
  }

  return edgeIndexes;
};
