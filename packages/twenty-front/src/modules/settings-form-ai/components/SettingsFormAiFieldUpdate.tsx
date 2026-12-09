import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledFieldUpdate = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
`;

type SettingsFormAiFieldUpdateProps = {
  label: string;
};

export const SettingsFormAiFieldUpdate = ({
  label,
}: SettingsFormAiFieldUpdateProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  return (
    <StyledFieldUpdate>
      <IconInfoCircle size={theme.icon.size.sm} />
      {t`Kept your edit to ${label}`}
    </StyledFieldUpdate>
  );
};
