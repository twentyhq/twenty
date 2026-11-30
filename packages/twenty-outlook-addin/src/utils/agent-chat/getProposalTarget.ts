import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { type ProposalTarget } from '../../types/ProposalTarget';

// Updates, deletes and merges name their records by id or by filter, never by name
export const getProposalTarget = (
  proposalArguments: Record<string, unknown>,
): ProposalTarget | null => {
  const { id, recordId, ids, filter } = proposalArguments;
  const singleId = isNonEmptyString(id) ? id : recordId;

  if (isNonEmptyString(singleId)) {
    return { type: 'ids', ids: [singleId] };
  }

  if (isNonEmptyArray(ids) && ids.every(isNonEmptyString)) {
    return { type: 'ids', ids };
  }

  return isPlainObject(filter) ? { type: 'filter', filter } : null;
};
