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

  const body = await readEmailBody(item);

  return {
    id,
    subject: item.subject,
    from: item.from ? toContact(item.from) : null,
    to: (item.to ?? []).map(toContact),
    cc: (item.cc ?? []).map(toContact),
    receivedAt: item.dateTimeCreated?.toISOString() ?? null,
    bodyExcerpt: body.trim().slice(0, EMAIL_BODY_EXCERPT_MAX_LENGTH),
  };
};
