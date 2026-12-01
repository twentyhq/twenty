import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../shared/i18n';
import { getProposalObjectName } from '../utils/agent-chat/getProposalObjectName';
import { getProposalTarget } from '../utils/agent-chat/getProposalTarget';
import { fetchObjectMetadata } from '../utils/metadata/fetchObjectMetadata';
import { fetchProposalTargetRecords } from '../utils/metadata/fetchProposalTargetRecords';
import { findObjectMetadata } from '../utils/records/findObjectMetadata';
import { useAsyncData } from './useAsyncData';

export const useProposalTargetRecords = (proposal: ProposedToolCall) => {
  const objectName = getProposalObjectName(proposal);
  const target = getProposalTarget({
    proposalArguments: proposal.arguments,
    proposalRecordId: proposal.recordId,
  });

  return useAsyncData({
    key:
      isDefined(target) && isDefined(objectName)
        ? JSON.stringify({ objectName, target })
        : null,
    load: async () => {
      const recordsCannotBeShownError = new Error(
        i18n._('These records cannot be shown here.'),
      );

      if (!isDefined(objectName) || !isDefined(target)) {
        throw recordsCannotBeShownError;
      }

      const objectMetadata = findObjectMetadata({
        objectMetadataItems: await fetchObjectMetadata(),
        objectName,
      });

      if (!isDefined(objectMetadata)) {
        throw recordsCannotBeShownError;
      }

      return fetchProposalTargetRecords({ objectMetadata, target });
    },
  });
};
