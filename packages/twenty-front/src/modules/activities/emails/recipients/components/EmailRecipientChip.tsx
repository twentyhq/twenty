import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ChipsCombobox } from 'twenty-ui/primitives/input';
import { Avatar } from 'twenty-ui/primitives/data-display';

import { type EmailRecipientResolution } from '@/activities/emails/recipients/hooks/useEmailRecipientsResolution';
import { type EmailRecipient } from '@/activities/emails/recipients/types/EmailRecipient';
import { getEmailRecipientKey } from '@/activities/emails/recipients/utils/getEmailRecipientKey';
import { getEmailIdentityDisplayName } from '@/activities/emails/utils/getEmailIdentityDisplayName';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledContainer = styled.span`
  display: inline-flex;
  max-width: 100%;
  min-width: 0;

  @keyframes email-recipient-chip-flash {
    0%,
    100% {
      filter: none;
    }
    50% {
      filter: brightness(0.85);
    }
  }

  &[data-flashing='true'] {
    animation: email-recipient-chip-flash 300ms ease-in-out 2;
  }
`;

type EmailRecipientChipProps = {
  recipient: EmailRecipient;
  resolution: EmailRecipientResolution | undefined;
  title: string;
  isInvalid?: boolean;
  isFlashing?: boolean;
  onDoubleClick?: () => void;
};

export const EmailRecipientChip = ({
  recipient,
  resolution,
  title,
  isInvalid = false,
  isFlashing = false,
  onDoubleClick,
}: EmailRecipientChipProps) => {
  const { t } = useLingui();
  const workspaceMember = resolution?.workspaceMember;
  const person = resolution?.person;

  const workspaceMemberFullName = isDefined(workspaceMember)
    ? `${workspaceMember.name.firstName} ${workspaceMember.name.lastName}`.trim()
    : '';
  const personFullName = isDefined(person)
    ? `${person.firstName} ${person.lastName}`.trim()
    : '';

  const label = getEmailIdentityDisplayName({
    personName: personFullName,
    workspaceMemberName: workspaceMemberFullName,
    displayName: recipient.displayName,
    handle: recipient.address,
  });

  return (
    <StyledContainer data-flashing={isFlashing}>
      <ChipsCombobox.Chip
        chipKey={getEmailRecipientKey(recipient.address)}
        title={title}
        isInvalid={isInvalid}
        selectOnClick={false}
        removeLabel={t`Remove ${recipient.address}`}
        onDoubleClick={onDoubleClick}
        startElement={
          (isDefined(workspaceMember) || isDefined(person)) && (
            <Avatar
              src={getAbsoluteImageUrl(
                workspaceMember?.avatarUrl ?? person?.avatarUrl,
              )}
              name={label}
              colorSeed={workspaceMember?.id ?? person?.id}
              size="sm"
              shape="circle"
            />
          )
        }
      >
        {label}
      </ChipsCombobox.Chip>
    </StyledContainer>
  );
};
