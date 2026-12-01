import { useEffect, useMemo, useState } from 'react';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type ProposalField } from '../types/ProposalField';
import { getProposalFields } from '../utils/agent-chat/getProposalFields';
import { getProposalObjectName } from '../utils/agent-chat/getProposalObjectName';
import { fetchObjectMetadata } from '../utils/metadata/fetchObjectMetadata';
import { fetchRecordLabel } from '../utils/metadata/fetchRecordLabel';
import { getErrorMessage } from '../utils/getErrorMessage';
import { resolveProposalFields } from '../utils/metadata/resolveProposalFields';

export const useResolvedProposalFields = (
  proposal: ProposedToolCall,
): { fields: ProposalField[]; errorMessage: string | null } => {
  const fields = useMemo(
    () => getProposalFields(proposal.arguments),
    [proposal.arguments],
  );
  const objectName = getProposalObjectName(proposal);
  // Tied to the fields it came from, so a new proposal never shows the previous one's result
  const [resolution, setResolution] = useState<{
    sourceFields: ProposalField[];
    fields: ProposalField[] | null;
    errorMessage: string | null;
  } | null>(null);

  useEffect(() => {
    if (!isDefined(objectName)) {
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
      .then((resolvedFields) => {
        if (isCurrent) {
          setResolution({
            sourceFields: fields,
            fields: resolvedFields,
            errorMessage: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setResolution({
            sourceFields: fields,
            fields: null,
            errorMessage: getErrorMessage(error),
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [fields, objectName]);

  const currentResolution =
    resolution?.sourceFields === fields ? resolution : null;

  return {
    fields: currentResolution?.fields ?? fields,
    errorMessage: currentResolution?.errorMessage ?? null,
  };
};
