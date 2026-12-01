import { isDefined } from 'twenty-shared/utils';
import { EMAIL_BODY_EXCERPT_MAX_LENGTH } from '../../constants/EMAIL_BODY_EXCERPT_MAX_LENGTH';
import { type EmailContact, type OpenEmail } from '../../types/OpenEmail';
import { getOpenEmailId } from './getOpenEmailId';
import { getOpenMessageItem } from './getOpenMessageItem';
import { readEmailBody } from './readEmailBody';

const toContact = ({
  displayName,
  emailAddress,
}: Office.EmailAddressDetails): EmailContact => ({ displayName, emailAddress });

export const readOpenEmail = async (): Promise<OpenEmail | null> => {
  const item = getOpenMessageItem();
  const id = getOpenEmailId();

  if (!isDefined(item) || !isDefined(id)) {
    return null;
  }

  // Without its body the email is still worth sending as context; the agent is told it is missing
  const body = await readEmailBody(item).catch(() => null);

  const trimmedBody = body?.trim() ?? null;

  return {
    id,
    subject: item.subject,
    from: isDefined(item.from) ? toContact(item.from) : null,
    to: (item.to ?? []).map(toContact),
    cc: (item.cc ?? []).map(toContact),
    // Read mode exposes when the item was created in the mailbox, not a separate receipt time
    createdAt: item.dateTimeCreated?.toISOString() ?? null,
    bodyExcerpt: trimmedBody?.slice(0, EMAIL_BODY_EXCERPT_MAX_LENGTH) ?? null,
    isBodyTruncated:
      isDefined(trimmedBody) &&
      trimmedBody.length > EMAIL_BODY_EXCERPT_MAX_LENGTH,
  };
};
