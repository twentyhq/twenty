import { styled } from '@linaria/react';
import { useState } from 'react';
import { Section } from 'twenty-ui/components/layout';
import { IconChevronRight } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

const StyledGroup = styled.div<{ isSection: boolean }>`
  padding-bottom: ${({ isSection }) =>
    isSection ? themeCssVariables.spacing[4] : '0'};
  padding-inline: ${({ isSection }) =>
    isSection ? 'var(--widget-card-padding-inline)' : '0'};
  padding-top: ${({ isSection }) =>
    isSection ? themeCssVariables.spacing[1] : '0'};

  &:first-of-type {
    padding-top: ${({ isSection }) =>
      isSection ? 'var(--widget-card-title-padding-top)' : '0'};
  }
`;

const StyledHeader = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: inherit;
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: ${themeCssVariables.spacing[1]};
  height: 24px;
  padding: 0;
  width: 100%;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent7};
    outline-offset: 2px;
  }
`;

const StyledTitleLabel = styled.div<{ isSection: boolean }>`
  color: ${({ isSection }) =>
    isSection
      ? themeCssVariables.font.color.primary
      : themeCssVariables.font.color.tertiary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledChevronWrapper = styled.div<{ isExpanded: boolean }>`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  transform: ${({ isExpanded }) =>
    isExpanded ? 'rotate(90deg)' : 'rotate(0deg)'};
  transition: transform
    calc(${themeCssVariables.animation.duration.normal} * 1s) ease;
`;

type FieldsWidgetGroupContainerProps = {
  children: React.ReactNode;
  title: string;
  defaultExpanded?: boolean;
  isSection?: boolean;
};

export const FieldsWidgetGroupContainer = ({
  children,
  title,
  defaultExpanded = true,
  isSection = false,
}: FieldsWidgetGroupContainerProps) => {
  const theme = useTheme();
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <Section.Root render={<StyledGroup isSection={isSection} />}>
      <Collapsible.Root open={isExpanded} onOpenChange={setIsExpanded}>
        <Collapsible.Trigger render={<StyledHeader />}>
          <StyledTitleLabel isSection={isSection}>{title}</StyledTitleLabel>
          <StyledChevronWrapper isExpanded={isExpanded}>
            <IconChevronRight size="12px" stroke={theme.icon.stroke.lg} />
          </StyledChevronWrapper>
        </Collapsible.Trigger>
        <Collapsible.Panel>{children}</Collapsible.Panel>
      </Collapsible.Root>
    </Section.Root>
  );
};
