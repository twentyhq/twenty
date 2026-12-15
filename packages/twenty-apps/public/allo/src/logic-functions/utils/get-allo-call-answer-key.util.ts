import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

// TODO(ehconitin): key on the call id once call.answered carries it; until then calls between the same numbers share one list, and racing deliveries can drop an answer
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
