import { MobileNavigationBarScrollEffect } from '@/navigation/components/MobileNavigationBarScrollEffect';
import { MOBILE_NAVIGATION_BAR_PADDING } from '@/navigation/constants/MobileNavigationBarPadding';
import { useMobileNavigationBarItems } from '@/navigation/hooks/useMobileNavigationBarItems';
import { isMobileNavigationBarVisibleState } from '@/navigation/states/isMobileNavigationBarVisibleState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { Fragment } from 'react';
import { useLocation } from 'react-router-dom';
import { INBOX_ATTENTION_LEVEL } from 'twenty-shared/ai';
import { IconButton } from 'twenty-ui/components/input';
import { Separator } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';
import { isAiChatPath } from '~/utils/isAiChatPath';

// Lets taps reach the page scrolling underneath; flex-start follows the writing direction.
const StyledFloatingContainer = styled.div`
  bottom: 0;
  display: flex;
  justify-content: flex-start;
  left: 0;
  padding: ${MOBILE_NAVIGATION_BAR_PADDING};
  padding-bottom: calc(
    ${MOBILE_NAVIGATION_BAR_PADDING} + env(safe-area-inset-bottom, 0px)
  );
  pointer-events: none;
  position: absolute;
  right: 0;
  z-index: ${RootStackingContextZIndices.MobileNavigationBar};

  @media print {
    display: none;
  }
`;

const StyledNavigationBar = styled.nav`
  align-items: center;
  backdrop-filter: ${themeCssVariables.blur.strong};
  background: ${themeCssVariables.background.transparent.primary};
  border: 1px solid ${themeCssVariables.border.color.transparentStrong};
  border-radius: ${themeCssVariables.border.radius.pill};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  corner-shape: round;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  justify-content: center;
  padding: ${themeCssVariables.spacing[1]};
  pointer-events: auto;
  transition:
    opacity calc(${themeCssVariables.animation.duration.normal} * 1s) ease,
    transform calc(${themeCssVariables.animation.duration.normal} * 1s) ease,
    visibility calc(${themeCssVariables.animation.duration.normal} * 1s);
  width: max-content;

  &[data-hidden] {
    opacity: 0;
    pointer-events: none;
    transform: translateY(calc(100% + ${themeCssVariables.spacing[4]}));
    visibility: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledSeparatorContainer = styled.div`
  align-self: center;
  display: flex;
  height: ${themeCssVariables.spacing[5]};
`;

const StyledIconContainer = styled.span`
  display: flex;
  position: relative;
`;

const navigationButtonClassName = css`
  block-size: ${themeCssVariables.spacing[10]};
  color: ${themeCssVariables.grayScale.gray10};
  inline-size: ${themeCssVariables.spacing[10]};

  &[aria-current='page'] {
    background: ${themeCssVariables.background.transparent.medium};
  }
`;

const navigationIconClassName = css`
  block-size: calc(${themeCssVariables.icon.size.lg} * 1px);
  inline-size: calc(${themeCssVariables.icon.size.lg} * 1px);
`;

export const MobileNavigationBar = () => {
  const { pathname } = useLocation();
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const isMobileNavigationBarVisible = useAtomStateValue(
    isMobileNavigationBarVisibleState,
  );
  const { items, activeItemName } = useMobileNavigationBarItems();

  // The chat page keeps the keyboard up and carries its own close button.
  const isHidden =
    isSidePanelOpened ||
    !isMobileNavigationBarVisible ||
    isAiChatPath(pathname);

  return (
    <>
      <MobileNavigationBarScrollEffect />
      <StyledFloatingContainer>
        <StyledNavigationBar
          data-hidden={isHidden ? '' : undefined}
          aria-hidden={isHidden}
          inert={isHidden || undefined}
        >
          {items.map(
            ({
              Icon,
              name,
              label,
              onClick,
              attentionLevel = INBOX_ATTENTION_LEVEL.NONE,
              hasDividerAfter,
            }) => (
              <Fragment key={name}>
                <IconButton
                  className={navigationButtonClassName}
                  variant="ghost"
                  shape="round"
                  aria-label={label}
                  aria-current={activeItemName === name ? 'page' : undefined}
                  onClick={onClick}
                  tabIndex={isHidden ? -1 : 0}
                >
                  <StyledIconContainer>
                    <Icon className={navigationIconClassName} aria-hidden />
                    {attentionLevel !== INBOX_ATTENTION_LEVEL.NONE && (
                      <StyledNavigationDrawerAttentionDot
                        data-attention-level={attentionLevel}
                        aria-hidden
                      />
                    )}
                  </StyledIconContainer>
                </IconButton>
                {hasDividerAfter && (
                  <StyledSeparatorContainer>
                    <Separator orientation="vertical" />
                  </StyledSeparatorContainer>
                )}
              </Fragment>
            ),
          )}
        </StyledNavigationBar>
      </StyledFloatingContainer>
    </>
  );
};
