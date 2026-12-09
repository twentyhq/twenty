import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledKeptFieldEdit = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
`;

type SettingsFormAiKeptFieldEditProps = {
  label: string;
};

export const SettingsFormAiKeptFieldEdit = ({
  label,
}: SettingsFormAiKeptFieldEditProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  return (
    <StyledKeptFieldEdit>
      <IconInfoCircle size={theme.icon.size.sm} />
      {t`Kept your edit to ${label}`}
    </StyledKeptFieldEdit>
  );
};
