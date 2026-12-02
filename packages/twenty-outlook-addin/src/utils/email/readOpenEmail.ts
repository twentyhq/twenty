import { isDefined } from 'twenty-shared/utils';

import { EMAIL_BODY_EXCERPT_MAX_LENGTH } from '../../constants/EMAIL_BODY_EXCERPT_MAX_LENGTH';
import { type EmailContact, type OpenEmail } from '../../types/OpenEmail';
import { getComposeMessageItem } from './getComposeMessageItem';
import { getOpenEmailId } from './getOpenEmailId';
import { getOpenMessageItem } from './getOpenMessageItem';
import { readComposeDraft } from './readComposeDraft';
import { readEmailBody } from './readEmailBody';

const toContact = ({
  displayName,
  emailAddress,
}: Office.EmailAddressDetails): EmailContact => ({ displayName, emailAddress });

// Without its body the email is still worth sending as context; the agent is told it is missing
const readBodyExcerpt = async (item: { body: Office.Body }) => {
  const body = await readEmailBody(item).catch(() => null);
  const trimmedBody = body?.trim() ?? null;

  return {
    bodyExcerpt: trimmedBody?.slice(0, EMAIL_BODY_EXCERPT_MAX_LENGTH) ?? null,
    isBodyTruncated:
      isDefined(trimmedBody) &&
      trimmedBody.length > EMAIL_BODY_EXCERPT_MAX_LENGTH,
  };
};

const readOpenDraft = async (
  item: Office.MessageCompose,
): Promise<OpenEmail> => {
  // Like the body, missing details still leave a draft worth sending as context
  const [draft, body] = await Promise.all([
    readComposeDraft(item).catch(() => ({ subject: '', to: [], cc: [] })),
    readBodyExcerpt(item),
  ]);
  const userProfile = Office.context.mailbox.userProfile;

  return {
    // A draft changes as it is written, so its content is what tells one version from the next
    id: JSON.stringify([draft, body.bodyExcerpt]),
    subject: draft.subject,
    from: isDefined(userProfile)
      ? {
          displayName: userProfile.displayName,
          emailAddress: userProfile.emailAddress,
        }
      : null,
    to: draft.to,
    cc: draft.cc,
    createdAt: null,
    ...body,
    isDraft: true,
  };
};

export const readOpenEmail = async (): Promise<OpenEmail | null> => {
  const composeItem = getComposeMessageItem();

  if (isDefined(composeItem)) {
    return readOpenDraft(composeItem);
  }

  const item = getOpenMessageItem();
  const id = getOpenEmailId();

  if (!isDefined(item) || !isDefined(id)) {
    return null;
  }

  return {
    id,
    subject: item.subject,
    from: isDefined(item.from) ? toContact(item.from) : null,
    to: (item.to ?? []).map(toContact),
    cc: (item.cc ?? []).map(toContact),
    // Read mode exposes when the item was created in the mailbox, not a separate receipt time
    createdAt: item.dateTimeCreated?.toISOString() ?? null,
    ...(await readBodyExcerpt(item)),
    isDraft: false,
  };
};
