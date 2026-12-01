import { isNonEmptyString } from '@sniptt/guards';

import { SEARCH_QUERY } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { type RecordSummary } from '../../types/RecordSummary';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

type SearchNode = {
  recordId: string;
  objectNameSingular: string;
  objectLabelSingular: string;
  label: string;
  imageUrl: string | null;
};

const SEARCH_RESULT_LIMIT = 20;

export const searchRecords = async (
  searchInput: string,
): Promise<RecordSummary[]> => {
  const { search } = await requestGraphql<{
    search: { edges: { node: SearchNode }[] };
  }>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query: SEARCH_QUERY,
    variables: { searchInput, limit: SEARCH_RESULT_LIMIT },
  });

  return search.edges.map(({ node }) => ({
    objectName: node.objectNameSingular,
    objectLabel: node.objectLabelSingular,
    id: node.recordId,
    label: node.label,
    imageUrl: isNonEmptyString(node.imageUrl) ? node.imageUrl : null,
  }));
};
