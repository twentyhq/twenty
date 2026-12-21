import { INBOX_MESSAGE_PART_TYPES_SHOWN_TO_OTHERS } from 'src/engine/metadata-modules/ai/ai-history/constants/inbox-message-part-types-shown-to-others.constant';

export const filterPartsOfTurnActedByOthers = <TPart extends { type: string }>(
  parts: TPart[],
): TPart[] =>
  parts.filter(({ type }) =>
    INBOX_MESSAGE_PART_TYPES_SHOWN_TO_OTHERS.has(type),
  );
