import { INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR } from '../constants/inbox-assistant-mention-object-name-singular.const';
import { CHAT_REFERENCE_BODY_PATTERN } from '../constants/chat-reference-body-pattern.const';
import { isDefined } from '../../utils/validation/isDefined';

type ParsedInboxAssistantReferenceBody = {
  kind: 'record';
  objectNameSingular: string;
  recordId: string;
  displayName: string;
};

const INBOX_ASSISTANT_REFERENCE_BODY_REGEX = new RegExp(
  `^record:${INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR}:${INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR}:(${CHAT_REFERENCE_BODY_PATTERN})$`,
);

export const parseInboxAssistantReferenceBody = (
  body: string,
): ParsedInboxAssistantReferenceBody | undefined => {
  const match = body.match(INBOX_ASSISTANT_REFERENCE_BODY_REGEX);

  if (!isDefined(match) || match[0] !== body) {
    return undefined;
  }

  const [, displayName] = match;

  if (!isDefined(displayName)) {
    return undefined;
  }

  return {
    kind: 'record',
    objectNameSingular: INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
    recordId: INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
    displayName,
  };
};
