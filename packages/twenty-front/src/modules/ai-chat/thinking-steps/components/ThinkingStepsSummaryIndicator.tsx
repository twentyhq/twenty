import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { ShimmeringText } from '@/ai-chat/components/ShimmeringText';
import { RollingText } from '@/ui/layout/animation/components/RollingText';

const StyledShimmeringLabel = styled(ShimmeringText)`
  font-size: ${themeCssVariables.font.size.md};
  line-height: inherit;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledLabel = styled.span`
  font-size: ${themeCssVariables.font.size.md};
  line-height: inherit;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type ThinkingStepsSummaryIndicatorProps = {
  labelKey: string;
  label: string;
  isShimmering?: boolean;
};

export const ThinkingStepsSummaryIndicator = ({
  labelKey,
  label,
  isShimmering = true,
}: ThinkingStepsSummaryIndicatorProps) => (
  <RollingText rollKey={labelKey} isClipped>
    {isShimmering ? (
      <StyledShimmeringLabel>{label}</StyledShimmeringLabel>
    ) : (
      <StyledLabel>{label}</StyledLabel>
    )}
  </RollingText>
);
