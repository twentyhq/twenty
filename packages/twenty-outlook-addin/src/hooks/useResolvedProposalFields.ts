import { useEffect, useMemo, useState } from 'react';
import { type ProposedToolCall } from 'twenty-shared/ai';

import { type ProposalField } from '../types/ProposalField';
import { getProposalFields } from '../utils/agent-chat/getProposalFields';
import { getProposalObjectName } from '../utils/agent-chat/getProposalObjectName';
import { fetchObjectMetadata } from '../utils/metadata/fetchObjectMetadata';
import { fetchRecordLabel } from '../utils/metadata/fetchRecordLabel';
import { resolveProposalFields } from '../utils/metadata/resolveProposalFields';

// Shows the raw arguments at once, then the workspace's labels and related record names once loaded
export const useResolvedProposalFields = (
  proposal: ProposedToolCall,
): ProposalField[] => {
  const fields = useMemo(
    () => getProposalFields(proposal.arguments),
    [proposal.arguments],
  );
  const [resolvedFields, setResolvedFields] = useState<ProposalField[] | null>(
    null,
  );
  const objectName = getProposalObjectName(proposal);

  useEffect(() => {
    if (objectName === null) {
      return;
    }

    let isCurrent = true;

    fetchObjectMetadata()
      .then((objectMetadataItems) =>
        resolveProposalFields({
          fields,
          objectName,
          objectMetadataItems,
          fetchRecordLabel,
        }),
      )
      .then((nextFields) => {
        if (isCurrent) {
          setResolvedFields(nextFields);
        }
      })
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [fields, objectName]);

  return resolvedFields ?? fields;
};
