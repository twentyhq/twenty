import { type RefObject } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useLingui } from '@lingui/react/macro';

import { EmailRecipientChip } from '@/activities/emails/recipients/components/EmailRecipientChip';
import { EmailRecipientChipMenuContent } from '@/activities/emails/recipients/components/EmailRecipientChipMenuContent';
import { type EmailRecipientResolution } from '@/activities/emails/recipients/hooks/useEmailRecipientsResolution';
import { type EmailRecipient } from '@/activities/emails/recipients/types/EmailRecipient';
import { formatEmailRecipient } from '@/activities/emails/recipients/utils/formatEmailRecipient';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

type EmailRecipientsFieldChipProps = {
  dropdownId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  recipient: EmailRecipient;
  resolution: EmailRecipientResolution | undefined;
  isInvalid: boolean;
  isFlashing: boolean;
  onEdit: () => void;
  onRemove: () => void;
};

export const EmailRecipientsFieldChip = ({
  dropdownId,
  inputRef,
  recipient,
  resolution,
  isInvalid,
  isFlashing,
  onEdit,
  onRemove,
}: EmailRecipientsFieldChipProps) => {
  const { t } = useLingui();

  return (
    <DropdownRoot dropdownId={dropdownId} type="menu">
      <Dropdown.Trigger render={<div />} nativeButton={false} tabIndex={-1}>
        <EmailRecipientChip
          recipient={recipient}
          resolution={resolution}
          title={
            isInvalid
              ? t`Invalid email address`
              : formatEmailRecipient(recipient)
          }
          isInvalid={isInvalid}
          isFlashing={isFlashing}
          onDoubleClick={onEdit}
        />
      </Dropdown.Trigger>
      <DropdownContent
        align="start"
        width={280}
        initialFocus={false}
        finalFocus={inputRef}
      >
        <EmailRecipientChipMenuContent
          recipient={recipient}
          resolution={resolution}
          isInvalid={isInvalid}
          onEdit={onEdit}
          onRemove={onRemove}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
