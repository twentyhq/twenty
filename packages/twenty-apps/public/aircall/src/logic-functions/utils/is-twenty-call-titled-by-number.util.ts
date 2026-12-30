import { buildTwentyCallTitle } from 'src/logic-functions/utils/build-twenty-call-title.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

const TITLE_START = buildTwentyCallTitle('');
const PHONE_NUMBER = /^[\d\s()+.-]+$/;

// Aircall formats the number, so only its digits can be compared with the handle
export const isTwentyCallTitledByNumber = ({
  title,
  handle,
}: {
  title: string;
  handle: string;
}): boolean => {
  const externalParty = title.slice(TITLE_START.length);

  return (
    title.startsWith(TITLE_START) &&
    PHONE_NUMBER.test(externalParty) &&
    getPhoneDigits(externalParty) === getPhoneDigits(handle)
  );
};
