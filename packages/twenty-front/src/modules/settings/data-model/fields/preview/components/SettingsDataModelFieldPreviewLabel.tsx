import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledPlaceholder = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

type SettingsDataModelFieldPreviewLabelProps = {
  label?: string | null;
};

export const SettingsDataModelFieldPreviewLabel = ({
  label,
}: SettingsDataModelFieldPreviewLabelProps) => {
  const { t } = useLingui();

  if (isNonEmptyString(label?.trim())) {
    return <>{label}:</>;
  }

  return <StyledPlaceholder>{t`Field name`}:</StyledPlaceholder>;
};
