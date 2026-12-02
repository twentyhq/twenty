import { useState } from 'react';
import { IconEdit, IconExternalLink } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { getComposeMessageItem } from '../../utils/email/getComposeMessageItem';
import { insertEmailProposalIntoDraft } from '../../utils/email/insertEmailProposalIntoDraft';
import { openEmailProposalInOutlook } from '../../utils/email/openEmailProposalInOutlook';
import { readEmailProposal } from '../../utils/email/readEmailProposal';
import { getErrorMessage } from '../../utils/getErrorMessage';

type OpenInOutlookButtonProps = {
  proposalArguments: Record<string, unknown>;
  isDisabled: boolean;
  onOpened: () => void;
};

export const OpenInOutlookButton = ({
  proposalArguments,
  isDisabled,
  onOpened,
}: OpenInOutlookButtonProps) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isHandingOff, setIsHandingOff] = useState(false);
  const isDraftOpen = isDefined(getComposeMessageItem());

  const handOffToOutlook = async () => {
    setErrorMessage(null);
    setIsHandingOff(true);

    try {
      if (isDraftOpen) {
        await insertEmailProposalIntoDraft(proposalArguments);
      } else {
        openEmailProposalInOutlook(readEmailProposal(proposalArguments));
      }
      onOpened();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsHandingOff(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        startIcon={isDraftOpen ? <IconEdit /> : <IconExternalLink />}
        disabled={isDisabled || isHandingOff}
        onClick={() => void handOffToOutlook()}
      >
        {isDraftOpen
          ? i18n._('Insert into my draft')
          : i18n._('Open in Outlook')}
      </Button>
      {isDefined(errorMessage) && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
    </>
  );
};
