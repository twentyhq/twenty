import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { styled } from '@linaria/react';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { useIcons } from 'twenty-ui/icon/provider';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledIconContainer = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: inline-flex;
  flex-shrink: 0;
`;

type FieldCategoryIconProps = {
  category: Pick<FieldMetadataCategoryOption, 'label' | 'icon'>;
  size?: 'sm' | 'md';
};

export const FieldCategoryIcon = ({
  category,
  size = 'md',
}: FieldCategoryIconProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();
  const CategoryIcon = getIcon(category.icon);

  return (
    <Tooltip
      content={category.label}
      delay={TooltipDelay.mediumDelay}
      positionMethod="fixed"
    >
      <StyledIconContainer role="img" aria-label={category.label}>
        <CategoryIcon
          size={theme.icon.size[size]}
          stroke={theme.icon.stroke.sm}
        />
      </StyledIconContainer>
    </Tooltip>
  );
};
