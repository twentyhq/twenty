import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useReducedMotion } from 'framer-motion';
import { type ReactNode, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronDown } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { holdElementInViewport } from '@/settings/utils/holdElementInViewport';

type SettingsAdvancedSectionsProps = {
  sectionLabels: string[];
  hasError?: boolean;
  children: ReactNode;
};

const VISIBLE_HINT_LABEL_COUNT = 3;
const MOTION_EASING = 'cubic-bezier(0.2, 0, 0, 1)';
const MOTION_DURATION = `calc(${themeCssVariables.animation.duration.normal} * 1s)`;
const FADE_DURATION = `calc(${themeCssVariables.animation.duration.fast} * 1s)`;
const HOVER_DURATION = `calc(${themeCssVariables.animation.duration.fast} * 1s)`;
const STAGGER_STEP = `calc(${themeCssVariables.animation.duration.instant} * 0.5s)`;

const panelMotionClassName = css`
  &&[data-dimension='height'] {
    transition:
      height ${MOTION_DURATION} ${MOTION_EASING},
      opacity ${FADE_DURATION} ease-out;
  }
`;

const StyledLabel = styled.span`
  flex-shrink: 0;
  transition: color ${HOVER_DURATION} ease;
  white-space: nowrap;
`;

const StyledHintTrack = styled.span<{ isVisible: boolean }>`
  display: block;
  min-width: 0;
  opacity: ${({ isVisible }) => (isVisible ? 1 : 0)};
  overflow: hidden;
  transition: opacity ${FADE_DURATION} ease-out;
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

const StyledChevron = styled.span<{ isOpen: boolean }>`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-shrink: 0;
  margin-left: ${themeCssVariables.spacing[2]};
  transform: ${({ isOpen }) => (isOpen ? 'rotate(180deg)' : 'rotate(0deg)')};
  transition:
    transform ${MOTION_DURATION} ${MOTION_EASING},
    color ${HOVER_DURATION} ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledRule = styled.span`
  background: ${themeCssVariables.border.color.medium};
  flex: 1 0 ${themeCssVariables.spacing[8]};
  height: 1px;
  margin-left: ${themeCssVariables.spacing[2]};
  transition: background ${HOVER_DURATION} ease;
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
    transition-duration: ${FADE_DURATION};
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
  children,
}: SettingsAdvancedSectionsProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const prefersReducedMotion = useReducedMotion() === true;
  const [isToggledOpen, setIsToggledOpen] = useState(false);
  const [isHintSettled, setIsHintSettled] = useState(true);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hintTrackRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const hintAnimationRef = useRef<Animation | null>(null);

  const isOpen = isToggledOpen || hasError;

  const hiddenLabelCount = sectionLabels.length - VISIBLE_HINT_LABEL_COUNT;
  const hint = sectionLabels.slice(0, VISIBLE_HINT_LABEL_COUNT).join(', ');

  const animateHintWidth = (nextIsOpen: boolean) => {
    const hintTrack = hintTrackRef.current;
    const hint = hintRef.current;

    if (!isDefined(hintTrack) || !isDefined(hint)) {
      return;
    }

    hintAnimationRef.current?.cancel();

    const hintAnimation = hintTrack.animate(
      [
        { width: `${hintTrack.getBoundingClientRect().width}px` },
        { width: `${nextIsOpen ? 0 : hint.scrollWidth}px` },
      ],
      {
        duration: theme.animation.duration.normal * 1000,
        easing: MOTION_EASING,
      },
    );

    hintAnimationRef.current = hintAnimation;
    hintAnimation.finished
      .then(() => setIsHintSettled(true))
      .catch(() => undefined);
  };

  const handleOpenChange = (nextIsOpen: boolean) => {
    setIsHintSettled(prefersReducedMotion);
    if (!prefersReducedMotion) {
      animateHintWidth(nextIsOpen);
    }

    if (isDefined(triggerRef.current)) {
      holdElementInViewport({
        element: triggerRef.current,
        durationInMs:
          (theme.animation.duration.normal + theme.animation.duration.fast) *
          1000,
        upcomingShrinkInPx: nextIsOpen
          ? 0
          : (panelRef.current?.offsetHeight ?? 0),
      });
    }
    setIsToggledOpen(nextIsOpen);
  };

  return (
    <Collapsible.Root open={isOpen} onOpenChange={handleOpenChange}>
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
        <StyledChevron isOpen={isOpen}>
          <IconChevronDown size={theme.icon.size.sm} />
        </StyledChevron>
        <StyledRule />
      </Collapsible.Trigger>
      <Collapsible.Panel
        ref={panelRef}
        dimension="height"
        className={panelMotionClassName}
        keepMounted
      >
        <StyledContent>{children}</StyledContent>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
