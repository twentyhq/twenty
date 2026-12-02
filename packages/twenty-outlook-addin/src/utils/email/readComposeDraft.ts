import { type ComposeDraft } from '../../types/ComposeDraft';
import { type EmailContact } from '../../types/OpenEmail';
import { runOfficeAsync } from './runOfficeAsync';

const readRecipients = (recipients: Office.Recipients) =>
  runOfficeAsync<Office.EmailAddressDetails[]>((callback) =>
    recipients.getAsync(callback),
  ).then((details) =>
    details.map(
      ({ displayName, emailAddress }): EmailContact => ({
        displayName,
        emailAddress,
      }),
    ),
  );

export const readComposeDraft = async (
  item: Office.MessageCompose,
): Promise<ComposeDraft> => {
  const [subject, to, cc, bcc] = await Promise.all([
    runOfficeAsync<string>((callback) => item.subject.getAsync(callback)),
    readRecipients(item.to),
    readRecipients(item.cc),
    readRecipients(item.bcc),
  ]);

  return { subject, to, cc, bcc };
};
