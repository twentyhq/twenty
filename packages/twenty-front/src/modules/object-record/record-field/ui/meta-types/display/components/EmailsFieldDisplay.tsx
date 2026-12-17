import { useFieldFocus } from '@/object-record/record-field/ui/hooks/useFieldFocus';
import { useOpenEmailInAppOrFallback } from '@/activities/emails/hooks/useOpenEmailInAppOrFallback';
import { useEmailsFieldDisplay } from '@/object-record/record-field/ui/meta-types/hooks/useEmailsFieldDisplay';
import { EmailsDisplay } from '@/ui/field/display/components/EmailsDisplay';
import { useLingui } from '@lingui/react/macro';
import React from 'react';
import { FieldMetadataSettingsOnClickAction } from 'twenty-shared/types';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

export const EmailsFieldDisplay = () => {
  const { fieldValue, fieldDefinition } = useEmailsFieldDisplay();
  const { isFocused } = useFieldFocus();
  const { copyToClipboard } = useCopyToClipboard();
  const { t } = useLingui();

  const onClickAction =
    fieldDefinition.metadata.settings?.clickAction ??
    FieldMetadataSettingsOnClickAction.OPEN_IN_APP;

  const isOpenInApp =
    onClickAction === FieldMetadataSettingsOnClickAction.OPEN_IN_APP;

  const { openEmail } = useOpenEmailInAppOrFallback();

  const handleEmailClick = (
    email: string,
    event: React.MouseEvent<HTMLElement>,
  ) => {
    if (onClickAction === FieldMetadataSettingsOnClickAction.COPY) {
      event.preventDefault();
      copyToClipboard(email, t`Email copied to clipboard`);

      return;
    }

    if (isOpenInApp) {
      event.preventDefault();
      openEmail(email);

      return;
    }
  };

  return (
    <EmailsDisplay
      value={fieldValue}
      categories={fieldDefinition.metadata.settings?.categories}
      isFocused={isFocused}
      onEmailClick={handleEmailClick}
    />
  );
};
