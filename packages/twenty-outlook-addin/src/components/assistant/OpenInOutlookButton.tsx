import { useState } from 'react';
import { IconExternalLink } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { openEmailProposalInOutlook } from '../../utils/email/openEmailProposalInOutlook';
import { readEmailProposal } from '../../utils/email/readEmailProposal';
import { getErrorMessage } from '../../utils/getErrorMessage';

type OpenInOutlookButtonProps = {
  proposalArguments: Record<string, unknown>;
};

export const OpenInOutlookButton = ({
  proposalArguments,
}: OpenInOutlookButtonProps) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const openInOutlook = () => {
    setErrorMessage(null);

    try {
      openEmailProposalInOutlook(readEmailProposal(proposalArguments));
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        startIcon={<IconExternalLink />}
        onClick={openInOutlook}
      >
        {i18n._('Open in Outlook')}
      </Button>
      {isDefined(errorMessage) && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
    </>
  );
};
