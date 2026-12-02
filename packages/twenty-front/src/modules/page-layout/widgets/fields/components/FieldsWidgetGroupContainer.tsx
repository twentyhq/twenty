import { styled } from '@linaria/react';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconChevronDown } from 'twenty-ui/icon';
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

  @media (hover: hover) {
    --fields-widget-group-chevron-opacity: 0;

    &:hover {
      --fields-widget-group-chevron-opacity: 1;
    }
  }
`;

const StyledHeader = styled.header`
  align-items: center;
  cursor: pointer;
  display: flex;
  height: 24px;
  justify-content: space-between;
`;

const StyledTitle = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledTitleLabel = styled.div<{ isSection: boolean }>`
  color: ${({ isSection }) =>
    isSection
      ? themeCssVariables.font.color.primary
      : themeCssVariables.font.color.tertiary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledFieldCount = styled.div`
  color: ${themeCssVariables.font.color.light};
`;

const StyledChevronWrapper = styled.div<{ isExpanded: boolean }>`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  opacity: var(--fields-widget-group-chevron-opacity, 1);
  transform: ${({ isExpanded }) =>
    isExpanded ? 'rotate(180deg)' : 'rotate(0deg)'};
  transition:
    opacity calc(${themeCssVariables.animation.duration.fast} * 1s) ease,
    transform calc(${themeCssVariables.animation.duration.normal} * 1s) ease;
`;

type FieldsWidgetGroupContainerProps = {
  children: React.ReactNode;
  title: string;
  fieldCount?: number;
  defaultExpanded?: boolean;
  isSection?: boolean;
};

export const FieldsWidgetGroupContainer = ({
  children,
  title,
  fieldCount,
  defaultExpanded = true,
  isSection = false,
}: FieldsWidgetGroupContainerProps) => {
  const theme = useTheme();
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const handleToggleGroup = () =>
    setIsExpanded((previousIsExpanded) => !previousIsExpanded);

  const shouldShowFieldCount = isDefined(fieldCount) && !isExpanded;

  return (
    <StyledGroup isSection={isSection}>
      <Section.Root>
        <StyledHeader onClick={handleToggleGroup}>
          <StyledTitle>
            <StyledTitleLabel isSection={isSection}>{title}</StyledTitleLabel>
            {shouldShowFieldCount && (
              <StyledFieldCount>{fieldCount}</StyledFieldCount>
            )}
          </StyledTitle>
          <StyledChevronWrapper isExpanded={isExpanded}>
            <IconChevronDown
              size={theme.icon.size.md}
              stroke={theme.icon.stroke.sm}
            />
          </StyledChevronWrapper>
        </StyledHeader>
        <Collapsible.Root open={isExpanded}>
          <Collapsible.Panel>{children}</Collapsible.Panel>
        </Collapsible.Root>
      </Section.Root>
    </StyledGroup>
  );
};
