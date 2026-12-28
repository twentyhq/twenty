import { TextLink } from 'twenty-ui/components/data-display';
import { parsePhoneNumber, type PhoneNumber } from 'libphonenumber-js';
import { type MouseEvent } from 'react';
import { isDefined } from 'twenty-shared/utils';

interface PhoneDisplayProps {
  value: PhoneDisplayValueProps;
}
type PhoneDisplayValueProps = {
  number: string | null | undefined;
  callingCode: string | null | undefined;
};

export const PhoneDisplay = ({
  value: { number, callingCode },
}: PhoneDisplayProps) => {
  if (!isDefined(number)) {
    return (
      <TextLink dir="ltr" href="#">
        {number}
      </TextLink>
    );
  }

  const callingCodeSanitized = callingCode?.replace('+', '');

  let parsedPhoneNumber: PhoneNumber | null = null;

  try {
    parsedPhoneNumber = parsePhoneNumber(number, {
      defaultCallingCode: callingCodeSanitized || '1',
    });
  } catch (error) {
    if (!(error instanceof Error)) {
      return (
        <TextLink dir="ltr" href="#">
          {number}
        </TextLink>
      );
    }
    if (error.message === 'NOT_A_NUMBER') {
      return (
        <TextLink dir="ltr" href="#">{`+${callingCodeSanitized}`}</TextLink>
      );
    }
    return (
      <TextLink dir="ltr" href="#">
        {number}
      </TextLink>
    );
  }

  const URI = parsedPhoneNumber.getURI();
  const formattedPhoneNumber = parsedPhoneNumber.formatInternational();
  return (
    <TextLink
      dir="ltr"
      href={URI}
      onClick={(event: MouseEvent<HTMLElement>) => {
        event.stopPropagation();
      }}
    >
      {formattedPhoneNumber || number}
    </TextLink>
  );
};
