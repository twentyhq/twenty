import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { ChipsCombobox } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { ComposerFieldRow } from '@/activities/components/ComposerFieldRow';
import { EmailRecipientChip } from '@/activities/emails/recipients/components/EmailRecipientChip';
import { EMAIL_RECIPIENTS_FIELD_IDS } from '@/activities/emails/recipients/constants/EmailRecipientsFieldIds';
import { useEmailRecipientsResolution } from '@/activities/emails/recipients/hooks/useEmailRecipientsResolution';
import { type EmailRecipientsByFieldId } from '@/activities/emails/recipients/types/EmailRecipientsByFieldId';
import { type EmailRecipientsFieldId } from '@/activities/emails/recipients/types/EmailRecipientsFieldId';
import { formatEmailRecipient } from '@/activities/emails/recipients/utils/formatEmailRecipient';
import { getEmailRecipientKey } from '@/activities/emails/recipients/utils/getEmailRecipientKey';

const StyledChips = styled.div`
  min-height: ${themeCssVariables.spacing[7]};
`;

type EmailRecipientsReadonlyFieldsProps = {
  recipientsByFieldId: EmailRecipientsByFieldId;
};

export const EmailRecipientsReadonlyFields = ({
  recipientsByFieldId,
}: EmailRecipientsReadonlyFieldsProps) => {
  const { t } = useLingui();
  const { resolutionByRecipientKey } = useEmailRecipientsResolution({
    recipients: Object.values(recipientsByFieldId).flat(),
  });

  const labelByFieldId: Record<EmailRecipientsFieldId, string> = {
    to: t`To`,
    cc: t`Cc`,
    bcc: t`Bcc`,
  };

  return EMAIL_RECIPIENTS_FIELD_IDS.filter(
    (fieldId) =>
      fieldId === 'to' || isNonEmptyArray(recipientsByFieldId[fieldId]),
  ).map((fieldId) => (
    <ComposerFieldRow key={fieldId} label={labelByFieldId[fieldId]}>
      <ChipsCombobox.Root
        render={<StyledChips />}
        aria-label={labelByFieldId[fieldId]}
        readOnly
        chipKeys={recipientsByFieldId[fieldId].map((recipient) =>
          getEmailRecipientKey(recipient.address),
        )}
      >
        {recipientsByFieldId[fieldId].map((recipient) => (
          <EmailRecipientChip
            key={recipient.address}
            recipient={recipient}
            resolution={resolutionByRecipientKey.get(
              getEmailRecipientKey(recipient.address),
            )}
            title={formatEmailRecipient(recipient)}
          />
        ))}
      </ChipsCombobox.Root>
    </ComposerFieldRow>
  ));
};
