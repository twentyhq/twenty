import { TextLink } from 'twenty-ui/components/data-display';
import { EllipsisDisplay } from '@/ui/field/display/components/internal/EllipsisDisplay/EllipsisDisplay';
import { type MouseEvent } from 'react';
import { isDefined } from 'twenty-shared/utils';

const validateEmail = (email: string) => {
  const emailParts = email.split('@');

  if (emailParts.length !== 2) {
    return false;
  }

  return true;
};

type EmailDisplayProps = {
  value: string | null | undefined;
};

export const EmailDisplay = ({ value }: EmailDisplayProps) => {
  if (!isDefined(value)) {
    return (
      <TextLink dir="ltr" href="#">
        {value}
      </TextLink>
    );
  }

  if (!validateEmail(value)) {
    return (
      <TextLink dir="ltr" href="#">
        {value}
      </TextLink>
    );
  }

  return (
    <EllipsisDisplay>
      <TextLink
        dir="ltr"
        href={`mailto:${value}`}
        onClick={(event: MouseEvent<HTMLElement>) => {
          event.stopPropagation();
        }}
      >
        {value}
      </TextLink>
    </EllipsisDisplay>
  );
};
