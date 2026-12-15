import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

// call.answered carries no call id, so it meets its call.completed on the direction and numbers
// TODO(ehconitin): match on the call id once Allo sends it with call.answered; until then,
// calls between the same numbers share one KV list, and concurrent deliveries can drop an answer
export const getAlloCallAnswerKey = ({
  direction,
  fromNumber,
  toNumber,
}: {
  direction: string | null;
  fromNumber: string | null;
  toNumber: string | null;
}): string =>
  `allo-call-answer:${direction ?? ''}:${getPhoneDigits(fromNumber)}:${getPhoneDigits(toNumber)}`;
