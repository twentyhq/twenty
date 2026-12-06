import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronRight } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { ShimmeringText } from '@/ai-chat/components/ShimmeringText';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

const StyledRowLabel = styled.div<{ isError: boolean }>`
  color: ${({ isError }) =>
    isError ? themeCssVariables.font.color.danger : 'inherit'};
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.regular};
  line-height: ${themeCssVariables.text.lineHeight.md};
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color calc(${themeCssVariables.animation.duration.fast} * 1s)
    ease-in-out;
  white-space: nowrap;
`;

const StyledLabelPrefix = styled.span`
  color: var(
    --thinking-step-prefix-color,
    ${themeCssVariables.font.color.secondary}
  );
`;

const StyledIconContainer = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.light};
  display: flex;
  justify-content: center;
  min-width: var(
    --thinking-step-icon-width,
    calc(${themeCssVariables.icon.size.sm} * 1px)
  );
`;

const StyledRowLabelContainer = styled.div`
  align-items: center;
  display: flex;
  flex: 1;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledRowText = styled.div`
  align-items: baseline;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledChevronContainer = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.light};
  display: flex;
  justify-content: center;
  transform: rotate(0deg);
  transition: transform calc(${themeCssVariables.animation.duration.fast} * 1s)
    ease-in-out;

  [data-panel-open] & {
    transform: rotate(90deg);
  }
`;

const StyledRowContainer = styled.div`
  display: flex;
  flex-direction: column;

  &[data-align-with-avatar] {
    --thinking-step-icon-width: ${themeCssVariables.spacing[4]};
  }
`;

const StyledRow = styled.div<{ isExpandable: boolean }>`
  align-items: center;
  background: none;
  border: none;
  color: ${themeCssVariables.font.color.tertiary};
  cursor: ${({ isExpandable }) => (isExpandable ? 'pointer' : 'default')};
  display: flex;
  font-family: inherit;
  gap: ${themeCssVariables.spacing[2]};
  min-height: 24px;
  padding: 0;
  text-align: left;
  transition: color calc(${themeCssVariables.animation.duration.fast} * 1s)
    ease-in-out;
  width: 100%;

  &:hover {
    color: ${({ isExpandable }) =>
      isExpandable
        ? themeCssVariables.font.color.primary
        : themeCssVariables.font.color.tertiary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 2px;
  }
`;

const StyledShimmeringLabel = styled(ShimmeringText)`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledRowDetail = styled.span`
  color: ${themeCssVariables.font.color.light};
  flex-shrink: 1;
  font-size: ${themeCssVariables.font.size.sm};
  line-height: ${themeCssVariables.text.lineHeight.md};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledRowAction = styled.div`
  display: flex;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity calc(${themeCssVariables.animation.duration.fast} * 1s)
    ease-in-out;

  [data-thinking-step-row]:hover &,
  [data-thinking-step-row]:focus-within & {
    opacity: 1;
  }
`;

const StyledDetails = styled.div`
  padding-left: calc(
    var(
        --thinking-step-icon-width,
        calc(${themeCssVariables.icon.size.sm} * 1px)
      ) +
      ${themeCssVariables.spacing[2]}
  );
  padding-top: ${themeCssVariables.spacing[1]};
`;

type ThinkingStepRowLayoutProps = {
  icon: ReactNode;
  label: string;
  labelPrefix?: string;
  alignWithAvatar?: boolean;
  isActive: boolean;
  detail?: ReactNode;
  isError?: boolean;
} & (
  | { details?: ReactNode; action?: never }
  | { details?: never; action?: ReactNode }
);

export const ThinkingStepRowLayout = ({
  icon,
  label,
  labelPrefix,
  alignWithAvatar,
  isActive,
  detail,
  details,
  action,
  isError = false,
}: ThinkingStepRowLayoutProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isExpandable = isDefined(details);
  const hasLabelPrefix = isNonEmptyString(labelPrefix);

  const rowContent = (
    <>
      <StyledIconContainer>{icon}</StyledIconContainer>
      <StyledRowLabelContainer>
        <StyledRowText>
          <StyledRowLabel isError={isError}>
            {isActive ? (
              <StyledShimmeringLabel>{label}</StyledShimmeringLabel>
            ) : (
              <OverflowingTextWithTooltip
                text={
                  hasLabelPrefix ? (
                    <>
                      <StyledLabelPrefix>{labelPrefix}</StyledLabelPrefix>{' '}
                      {label}
                    </>
                  ) : (
                    label
                  )
                }
                tooltipContent={
                  hasLabelPrefix ? `${labelPrefix} ${label}`.trim() : label
                }
                tooltipDelay={TooltipDelay.shortDelay}
              />
            )}
          </StyledRowLabel>
          {isDefined(detail) && <StyledRowDetail>{detail}</StyledRowDetail>}
        </StyledRowText>
        {isExpandable && (
          <StyledChevronContainer>
            <IconChevronRight size={14} />
          </StyledChevronContainer>
        )}
        {!isExpandable && isDefined(action) && (
          <StyledRowAction>{action}</StyledRowAction>
        )}
      </StyledRowLabelContainer>
    </>
  );

  return (
    <Collapsible.Root
      open={isExpanded}
      onOpenChange={setIsExpanded}
      render={
        <StyledRowContainer
          data-thinking-step-row
          data-hover-card-ignore
          data-align-with-avatar={alignWithAvatar || undefined}
        />
      }
    >
      {isExpandable ? (
        <Collapsible.Trigger render={<StyledRow as="button" isExpandable />}>
          {rowContent}
        </Collapsible.Trigger>
      ) : (
        <StyledRow isExpandable={false}>{rowContent}</StyledRow>
      )}

      {isExpandable && (
        <Collapsible.Panel>
          <StyledDetails>{details}</StyledDetails>
        </Collapsible.Panel>
      )}
    </Collapsible.Root>
  );
};
