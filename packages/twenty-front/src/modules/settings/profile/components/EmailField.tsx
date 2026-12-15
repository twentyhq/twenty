import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';

import { currentUserState } from '@/auth/states/currentUserState';
import { useCanEditProfileField } from '@/settings/profile/hooks/useCanEditProfileField';
import { useUpdateEmail } from '@/settings/profile/hooks/useUpdateEmail';
import { TwoFactorAuthenticationOtpConfirmationDialog } from '@/settings/two-factor-authentication/components/TwoFactorAuthenticationOtpConfirmationDialog';
import { useCurrentUserWorkspaceTwoFactorAuthentication } from '@/settings/two-factor-authentication/hooks/useCurrentUserWorkspaceTwoFactorAuthentication';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { IconCheck, IconPencil, IconX } from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { Button, ButtonGroup } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

const CHANGE_EMAIL_TWO_FACTOR_AUTHENTICATION_DIALOG_ID =
  'change-email-two-factor-authentication-dialog';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledFieldRow = styled.div`
  align-items: stretch;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledActionWrapper = styled.div`
  align-items: stretch;
  display: flex;
`;

const StyledActionButtonContainer = styled.div`
  align-items: stretch;
  display: inline-flex;
  height: 100%;
  justify-content: center;
`;

export const EmailField = () => {
  const { t } = useLingui();
  const currentUser = useAtomStateValue(currentUserState);
  const { canEdit, isBlockedByWorkspaceLimit } =
    useCanEditProfileField('email');
  const { updateEmail } = useUpdateEmail();
  const { openDialog } = useDialog();
  const { currentUserWorkspaceTwoFactorAuthenticationMethods } =
    useCurrentUserWorkspaceTwoFactorAuthentication();

  const hasTwoFactorAuthenticationMethod =
    currentUserWorkspaceTwoFactorAuthenticationMethods['TOTP']?.status ===
    'VERIFIED';

  const [draftEmail, setDraftEmail] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const currentEmail = currentUser?.email ?? '';

  const normalizedDraftEmail = draftEmail.trim().toLowerCase();

  const isEmailChanged =
    normalizedDraftEmail.length > 0 && normalizedDraftEmail !== currentEmail;
  const isEmailFormatValid =
    normalizedDraftEmail.includes('@') && !normalizedDraftEmail.endsWith('@');

  const isSaveDisabled =
    !canEdit || !isEditing || !isEmailChanged || !isEmailFormatValid;

  const handleStartEditing = () => {
    if (!canEdit) {
      return;
    }

    setDraftEmail(currentEmail);
    setIsEditing(true);
  };

  const handleCancelEditing = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (isSaveDisabled) {
      return;
    }

    if (hasTwoFactorAuthenticationMethod) {
      openDialog(CHANGE_EMAIL_TWO_FACTOR_AUTHENTICATION_DIALOG_ID);
      return;
    }

    setIsEditing(false);
    await updateEmail({ email: normalizedDraftEmail });
  };

  const handleTwoFactorAuthenticationConfirm = async (otp: string) => {
    setIsEditing(false);
    await updateEmail({ email: normalizedDraftEmail, otp });
  };

  const currentUserId = currentUser?.id;
  const shouldShowWorkspaceLimitTooltip =
    !isEditing && isBlockedByWorkspaceLimit;

  return (
    <StyledContainer>
      <StyledFieldRow>
        <SettingsTextInput
          instanceId={`user-email-${currentUserId}`}
          value={isEditing ? draftEmail : currentEmail}
          onChange={setDraftEmail}
          disabled={!canEdit || !isEditing}
          fullWidth
          type="email"
          onInputEnter={handleSave}
        />
        {isEditing ? (
          <ButtonGroup key="editing" aria-label={t`Edit email`}>
            <Button
              startIcon={<IconCheck />}
              aria-label={t`Save`}
              size="md"
              onClick={handleSave}
              disabled={isSaveDisabled}
              type="button"
              variant="outline"
            />

            <Button
              startIcon={<IconX />}
              aria-label={t`Cancel`}
              size="md"
              onClick={handleCancelEditing}
              type="button"
              variant="outline"
            />
          </ButtonGroup>
        ) : (
          <StyledActionWrapper key="view">
            <Tooltip
              content={t`You can't change your email because you belong to 2 or more workspaces.`}
              delay={TooltipDelay.noDelay}
              side="top"
              disabled={!shouldShowWorkspaceLimitTooltip}
            >
              <StyledActionButtonContainer>
                <Button
                  startIcon={<IconPencil />}
                  aria-label={t`Edit`}
                  variant="outline"
                  size="md"
                  onClick={handleStartEditing}
                  disabled={!canEdit}
                  type="button"
                />
              </StyledActionButtonContainer>
            </Tooltip>
          </StyledActionWrapper>
        )}
      </StyledFieldRow>
      <TwoFactorAuthenticationOtpConfirmationDialog
        dialogId={CHANGE_EMAIL_TWO_FACTOR_AUTHENTICATION_DIALOG_ID}
        title={t`Change email`}
        description={t`Confirm it is you before changing your email address.`}
        confirmButtonText={t`Change email`}
        onConfirm={handleTwoFactorAuthenticationConfirm}
      />
    </StyledContainer>
  );
};
