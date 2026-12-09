import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconCheck, IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';

const StyledFieldUpdate = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
`;

type SettingsFormAiFieldUpdateProps = {
  fieldUpdate: Pick<SettingsFormAiFieldUpdateOutcome, 'label' | 'status'>;
};

export const SettingsFormAiFieldUpdate = ({
  fieldUpdate: { label, status },
}: SettingsFormAiFieldUpdateProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  return (
    <StyledFieldUpdate>
      {status === 'APPLIED' ? (
        <IconCheck size={theme.icon.size.sm} />
      ) : (
        <IconInfoCircle size={theme.icon.size.sm} />
      )}
      {status === 'APPLIED'
        ? t`Updated ${label}`
        : t`Kept your edit to ${label}`}
    </StyledFieldUpdate>
  );
};
