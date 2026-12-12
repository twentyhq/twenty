import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconPaint } from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { useLayoutCustomizationRecordPageObject } from '@/layout-customization/hooks/useLayoutCustomizationRecordPageObject';

const StyledTitle = styled.div`
  align-items: center;
  display: flex;
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;

  & > svg {
    flex-shrink: 0;
  }
`;

const StyledTitleText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const LayoutCustomizationBarTitle = () => {
  const theme = useTheme();
  const { t } = useLingui();
  const { recordPageLayoutObject } = useLayoutCustomizationRecordPageObject();

  const title = isDefined(recordPageLayoutObject)
    ? t`${recordPageLayoutObject.labelPlural} layout edition`
    : t`Layout customization`;

  return (
    <StyledTitle>
      <IconPaint size={theme.icon.size.md} />
      <StyledTitleText>{title}</StyledTitleText>
    </StyledTitle>
  );
};
