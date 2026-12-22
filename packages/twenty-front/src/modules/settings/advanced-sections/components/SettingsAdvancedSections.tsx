import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronExpand } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { SettingsAdvancedSectionsViewportHoldReleaseEffect } from '@/settings/advanced-sections/components/SettingsAdvancedSectionsViewportHoldReleaseEffect';
import { useHintWidthAnimation } from '@/settings/advanced-sections/hooks/useHintWidthAnimation';
import { holdElementInViewport } from '@/settings/advanced-sections/utils/holdElementInViewport';

type SettingsAdvancedSectionsProps = {
  sectionLabels: string[];
  hasError?: boolean;
  openRequestKey?: string;
  children: ReactNode;
};

const VISIBLE_HINT_LABEL_COUNT = 3;
const MOTION_EASING = 'cubic-bezier(0.2, 0, 0, 1)';
const MOTION_DURATION = `calc(${themeCssVariables.animation.duration.normal} * 1s)`;
const FAST_DURATION = `calc(${themeCssVariables.animation.duration.fast} * 1s)`;
const STAGGER_STEP = `calc(${themeCssVariables.animation.duration.instant} * 0.5s)`;

const StyledLabel = styled.span`
  flex-shrink: 0;
  transition: color ${FAST_DURATION} ease;
  white-space: nowrap;
`;

const StyledHintTrack = styled.span<{ isVisible: boolean }>`
  display: block;
  min-width: 0;
  opacity: ${({ isVisible }) => (isVisible ? 1 : 0)};
  overflow: hidden;
  transition: opacity ${FAST_DURATION} ease-out;
  width: ${({ isVisible }) => (isVisible ? 'auto' : '0')};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledHint = styled.span<{ isSettled: boolean }>`
  color: ${themeCssVariables.font.color.tertiary};
  display: block;
  font-weight: ${themeCssVariables.font.weight.regular};
  overflow: hidden;
  padding-left: ${themeCssVariables.spacing[2]};
  text-overflow: ${({ isSettled }) => (isSettled ? 'ellipsis' : 'clip')};
  white-space: nowrap;
`;

// The chevron slides with the hint width animation, so it rotates on the same curve
const chevronRotationClassName = css`
  transition-timing-function: ${MOTION_EASING};
`;

const StyledChevron = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-shrink: 0;
  margin-left: ${themeCssVariables.spacing[2]};
  transition: color ${FAST_DURATION} ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledRule = styled.span`
  background: ${themeCssVariables.border.color.medium};
  flex: 1 0 ${themeCssVariables.spacing[8]};
  height: 1px;
  margin-left: ${themeCssVariables.spacing[2]};
  transition: background ${FAST_DURATION} ease;
`;

const StyledTrigger = styled.button`
  align-items: center;
  background: none;
  border: none;
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: ${themeCssVariables.spacing[8]};
  padding: 0;
  text-align: left;
  width: 100%;

  &:hover ${StyledLabel} {
    color: ${themeCssVariables.font.color.primary};
  }

  &:hover ${StyledChevron} {
    color: ${themeCssVariables.font.color.secondary};
  }

  &:hover ${StyledRule} {
    background: ${themeCssVariables.border.color.strong};
  }

  &:focus-visible {
    border-radius: ${themeCssVariables.border.radius.sm};
    outline: 2px solid ${themeCssVariables.accent.accent7};
    outline-offset: 2px;
  }
`;

const StyledContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
  padding-top: ${themeCssVariables.spacing[6]};

  & > * {
    transition:
      opacity ${MOTION_DURATION} ease-out,
      transform ${MOTION_DURATION} ${MOTION_EASING};
  }

  [data-open] > & > *:nth-child(2) {
    transition-delay: ${STAGGER_STEP};
  }

  [data-open] > & > *:nth-child(3) {
    transition-delay: calc(2 * ${STAGGER_STEP});
  }

  [data-open] > & > *:nth-child(n + 4) {
    transition-delay: calc(3 * ${STAGGER_STEP});
  }

  [data-starting-style] > & > *,
  [data-ending-style] > & > * {
    opacity: 0;
    transform: translateY(calc(-1 * ${themeCssVariables.spacing[3]}));
  }

  [data-ending-style] > & > * {
    transition-duration: ${FAST_DURATION};
  }

  @media (prefers-reduced-motion: reduce) {
    & > * {
      transition: none;
    }
  }
`;

export const SettingsAdvancedSections = ({
  sectionLabels,
  hasError = false,
  openRequestKey,
  children,
}: SettingsAdvancedSectionsProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [isToggledOpen, setIsToggledOpen] = useState(false);
  const [dismissedOpenRequestKey, setDismissedOpenRequestKey] =
    useState<string>();
  const [releaseViewportHold, setReleaseViewportHold] = useState<() => void>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { hintTrackRef, hintRef, isHintSettled, animateHintWidth } =
    useHintWidthAnimation({
      durationInMs: theme.animation.duration.normal * 1000,
      easing: MOTION_EASING,
    });

  if (hasError && !isToggledOpen) {
    setIsToggledOpen(true);
  }

  const isOpenRequested =
    isDefined(openRequestKey) && openRequestKey !== dismissedOpenRequestKey;
  const isOpen = isToggledOpen || hasError || isOpenRequested;

  const hiddenLabelCount = sectionLabels.length - VISIBLE_HINT_LABEL_COUNT;
  const hint = sectionLabels.slice(0, VISIBLE_HINT_LABEL_COUNT).join(', ');

  const handleOpenChange = (nextIsOpen: boolean) => {
    if (!nextIsOpen && hasError) {
      return;
    }

    animateHintWidth(nextIsOpen);

    if (isDefined(triggerRef.current)) {
      const releaseHold = holdElementInViewport({
        element: triggerRef.current,
        durationInMs:
          (theme.animation.duration.normal + theme.animation.duration.fast) *
          1000,
        upcomingShrinkInPx: nextIsOpen
          ? 0
          : (panelRef.current?.offsetHeight ?? 0),
      });

      setReleaseViewportHold(() => releaseHold);
    }
    setIsToggledOpen(nextIsOpen);

    if (!nextIsOpen) {
      setDismissedOpenRequestKey(openRequestKey);
    }
  };

  return (
    <Collapsible.Root open={isOpen} onOpenChange={handleOpenChange}>
      <SettingsAdvancedSectionsViewportHoldReleaseEffect
        releaseViewportHold={releaseViewportHold}
      />
      <Collapsible.Trigger render={<StyledTrigger ref={triggerRef} />}>
        <StyledLabel>
          {isOpen ? t`Hide advanced settings` : t`Show advanced settings`}
        </StyledLabel>
        <StyledHintTrack
          ref={hintTrackRef}
          isVisible={!isOpen}
          aria-hidden={isOpen}
        >
          <StyledHint ref={hintRef} isSettled={isHintSettled}>
            {hiddenLabelCount > 0 ? `${hint} +${hiddenLabelCount}` : hint}
          </StyledHint>
        </StyledHintTrack>
        <StyledChevron>
          <IconChevronExpand
            isExpanded={isOpen}
            size={theme.icon.size.sm}
            className={chevronRotationClassName}
          />
        </StyledChevron>
        <StyledRule />
      </Collapsible.Trigger>
      <Collapsible.Panel ref={panelRef} dimension="height" keepMounted>
        <StyledContent>{children}</StyledContent>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
