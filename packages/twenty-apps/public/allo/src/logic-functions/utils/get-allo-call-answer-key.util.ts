import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

// call.answered carries no call id, so it meets its call.completed on the numbers and start time
// TODO(ehconitin): match on the call id once Allo sends it with call.answered
export const getAlloCallAnswerKey = ({
  direction,
  fromNumber,
  toNumber,
  startedAt,
}: {
  direction: string | null;
  fromNumber: string | null;
  toNumber: string | null;
  startedAt: string;
}): string =>
  `allo-call-answer:${direction ?? ''}:${getPhoneDigits(fromNumber)}:${getPhoneDigits(toNumber)}:${startedAt}`;
