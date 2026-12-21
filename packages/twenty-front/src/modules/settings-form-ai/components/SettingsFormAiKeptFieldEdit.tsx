import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';

const StyledKeptFieldEdit = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
`;

type SettingsFormAiKeptFieldEditProps = {
  label: string;
  status: Exclude<SettingsFormAiFieldUpdateOutcome['status'], 'APPLIED'>;
};

export const SettingsFormAiKeptFieldEdit = ({
  label,
  status,
}: SettingsFormAiKeptFieldEditProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  const messageByStatus = {
    REJECTED_EDITED_BY_USER: t`Kept your edit to ${label}`,
    REJECTED_UNKNOWN_ICON: t`Couldn't find that icon, kept the current one`,
    REJECTED_BY_FORM: t`Couldn't use that value for ${label}, kept the current one`,
  };

  return (
    <StyledKeptFieldEdit>
      <IconInfoCircle size={theme.icon.size.sm} />
      {messageByStatus[status]}
    </StyledKeptFieldEdit>
  );
};
