import { styled } from '@linaria/react';
import React, { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { SidePanelGroupCollapsibleHeading } from '@/side-panel/components/SidePanelGroupCollapsibleHeading';
import { SidePanelGroupHeading } from '@/side-panel/components/SidePanelGroupHeading';
import { type CommandMenuItemSectionContext } from '@/command-menu-item/types/CommandMenuItemSectionContext';
import { useLingui } from '@lingui/react/macro';

const StyledSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};

  & + & {
    margin-top: ${themeCssVariables.spacing[3]};
  }
`;

// Same width as a command's icon tile, so headings line up with command labels.
const StyledHeadingIcon = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  width: ${themeCssVariables.spacing[6]};
`;

const StyledHeadingText = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  min-width: 0;
`;

// Keyboard navigation scrolls the selected command into view, so the first
// command reserves room for its section header above it.
const StyledGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[0.5]};

  & > :first-child {
    scroll-margin-top: ${themeCssVariables.spacing[12]};
  }
`;

type SidePanelGroupCollapsible = {
  headerItemId: string;
  isOpen: boolean;
  preview: string;
  onToggle: () => void;
};

type SidePanelGroupProps = {
  heading: string;
  Icon?: IconComponent;
  context?: CommandMenuItemSectionContext;
  collapsible?: SidePanelGroupCollapsible;
  children: ReactNode;
};

export const SidePanelGroup = ({
  heading,
  Icon,
  context,
  collapsible,
  children,
}: SidePanelGroupProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  if (!isDefined(children) || !React.Children.count(children)) {
    return null;
  }

  const contextLabel = context?.label;

  const headingContent = (
    <>
      {isDefined(context?.icon) ? (
        <StyledHeadingIcon>{context.icon}</StyledHeadingIcon>
      ) : (
        isDefined(Icon) && (
          <StyledHeadingIcon>
            <Icon size={theme.icon.size.md} />
          </StyledHeadingIcon>
        )
      )}
      <StyledHeadingText>
        <OverflowingTextWithTooltip
          text={
            isDefined(contextLabel) ? t`${heading}: ${contextLabel}` : heading
          }
        />
      </StyledHeadingText>
    </>
  );

  const isOpen = collapsible?.isOpen ?? true;

  return (
    <StyledSection>
      {isDefined(collapsible) ? (
        <SidePanelGroupCollapsibleHeading
          headerItemId={collapsible.headerItemId}
          heading={heading}
          isOpen={collapsible.isOpen}
          preview={collapsible.preview}
          onToggle={collapsible.onToggle}
        >
          {headingContent}
        </SidePanelGroupCollapsibleHeading>
      ) : (
        <SidePanelGroupHeading>{headingContent}</SidePanelGroupHeading>
      )}
      {isOpen && <StyledGroup>{children}</StyledGroup>}
    </StyledSection>
  );
};
