import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type EmailContact } from '../../types/OpenEmail';
import { getComposeMessageItem } from './getComposeMessageItem';
import { getEmailBodyText } from './getEmailBodyText';
import { readComposeDraft, readRecipients } from './readComposeDraft';
import { readEmailProposal } from './readEmailProposal';
import { runOfficeAsync } from './runOfficeAsync';

const addMissingRecipients = async ({
  recipients,
  current,
  proposed,
}: {
  recipients: Office.Recipients;
  current: EmailContact[];
  proposed: string[];
}) => {
  const currentAddresses = current.map(({ emailAddress }) =>
    emailAddress.toLowerCase(),
  );
  const missing = proposed.filter(
    (address) => !currentAddresses.includes(address.toLowerCase()),
  );

  if (isNonEmptyArray(missing)) {
    await runOfficeAsync<void>((callback) =>
      recipients.addAsync(missing, callback),
    );
  }
};

// The body goes where the cursor is, so a reply keeps the quoted email below it
export const insertEmailProposalIntoDraft = async (
  proposalArguments: Record<string, unknown>,
) => {
  const item = getComposeMessageItem();

  if (!isDefined(item)) {
    throw new Error(i18n._('Open a draft in Outlook to insert this email.'));
  }

  const proposal = readEmailProposal(proposalArguments);
  const [draft, bcc, bodyType] = await Promise.all([
    readComposeDraft(item),
    readRecipients(item.bcc),
    runOfficeAsync<Office.CoercionType>((callback) =>
      item.body.getTypeAsync(callback),
    ),
  ]);

  if (
    !isNonEmptyString(draft.subject.trim()) &&
    isNonEmptyString(proposal.subject)
  ) {
    await runOfficeAsync<void>((callback) =>
      item.subject.setAsync(proposal.subject, callback),
    );
  }

  await addMissingRecipients({
    recipients: item.to,
    current: draft.to,
    proposed: proposal.to,
  });
  await addMissingRecipients({
    recipients: item.cc,
    current: draft.cc,
    proposed: proposal.cc,
  });
  await addMissingRecipients({
    recipients: item.bcc,
    current: bcc,
    proposed: proposal.bcc,
  });

  // Last, so a failure above leaves no body behind to be inserted twice on retry
  await runOfficeAsync<void>((callback) =>
    item.body.setSelectedDataAsync(
      bodyType === Office.CoercionType.Html
        ? proposal.htmlBody
        : (getEmailBodyText(proposalArguments.body) ?? ''),
      { coercionType: bodyType },
      callback,
    ),
  );
};
