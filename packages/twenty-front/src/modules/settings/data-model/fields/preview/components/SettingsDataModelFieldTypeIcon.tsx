import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { getSettingsFieldTypeConfig } from '@/settings/data-model/utils/getSettingsFieldTypeConfig';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

const StyledIconContainer = styled.span`
  display: flex;
  margin-right: calc(-1 * ${themeCssVariables.spacing[1]});
`;

type SettingsDataModelFieldTypeIconProps = {
  fieldType: SettingsFieldType;
};

export const SettingsDataModelFieldTypeIcon = ({
  fieldType,
}: SettingsDataModelFieldTypeIconProps) => {
  const theme = useTheme();
  const { i18n } = useLingui();
  const fieldTypeConfig = getSettingsFieldTypeConfig(fieldType);

  if (!isDefined(fieldTypeConfig)) {
    return null;
  }

  const FieldTypeIcon = fieldTypeConfig.Icon;

  return (
    <Tooltip
      content={i18n._(fieldTypeConfig.label)}
      side="top"
      delay={TooltipDelay.shortDelay}
    >
      <StyledIconContainer>
        <FieldTypeIcon size={theme.icon.size.md} />
      </StyledIconContainer>
    </Tooltip>
  );
};
