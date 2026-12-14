'use client';

import { isDefined } from 'twenty-shared/utils';

import { useLingui } from '@lingui/react';
import { msg } from '@lingui/core/macro';
import { styled } from '@linaria/react';
import { IconCheck } from '@/icons';
import { usePrefersReducedMotion } from '@/platform/motion';
import { color, radius, spacing } from '@/tokens';
import { cssVariableStyle } from '@/ui/css-variable-style';
import { STEP_CARD_CHROME } from '../integrator-step-visuals/step-card-chrome';
import { StepClickCursor } from '../integrator-step-visuals/StepClickCursor';
import { useStepAutoplayTime } from '../integrator-step-visuals/use-step-autoplay-time';
import { CreatorApplyStepVisual } from './CreatorApplyStepVisual';
import { CreatorLinkStepVisual } from './CreatorLinkStepVisual';
import { CreatorPayoutStepVisual } from './CreatorPayoutStepVisual';

import { revealBetween } from './reveal-between';

const { Stage, RowLabel } = STEP_CARD_CHROME;
const STEP_MS = 3200;
const SWIPE_END = 0.75;

const Frame = styled(Stage)`
  --panel-padding: clamp(${spacing(2)}, 3cqw, ${spacing(5)});
  --panel-inset: ${spacing(2)};
  --panel-icon-width: ${spacing(5)};
  --panel-column-gap: ${spacing(2)};
  --submit-height: ${spacing(10)};
  --form-width: 74cqw;
  --card-height: 80%;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: end;
  position: relative;

  @container (max-width: 380px) {
    > * {
      --form-width: calc(100cqw - ${spacing(4)});
    }
  }
`;

const Surface = styled.div`
  --edge: calc(var(--panel-padding) * (1 - var(--open)));
  align-self: end;
  color: ${color('white')};
  display: grid;
  grid-area: 1 / 1;
  min-height: calc(var(--card-height) * (1 - var(--ledger)));
  isolation: isolate;
  justify-self: end;
  opacity: var(--sent);
  position: relative;
  width: calc(
    var(--form-width) + (100cqw - var(--form-width)) * 0.45 *
      (var(--open) - var(--ledger))
  );

  &::before {
    background: color-mix(
      in srgb,
      color-mix(
        in srgb,
        ${color('blue')},
        ${color('white')} calc(100% * var(--paper))
      ),
      ${color('black')} calc(100% * var(--ledger))
    );
    border-top-left-radius: calc(${radius(5)} * var(--open));
    bottom: var(--edge);
    clip-path: polygon(
      0 0,
      100% 0,
      100% calc(100% - var(--cut)),
      calc(100% - var(--cut)) 100%,
      0 100%
    );
    --cut: calc(10px * (1 - var(--open)));
    content: '';
    inset-inline: var(--edge);
    position: absolute;
    top: calc(
      (100% - var(--panel-padding) - var(--submit-height)) * (1 - var(--open))
    );
    z-index: -1;
  }
`;

const SentTitle = styled(RowLabel)`
  align-items: center;
  bottom: calc(
    var(--panel-padding) + var(--submit-height) / 2 +
      (100% - 2 * var(--panel-padding) - var(--submit-height)) * var(--open)
  );
  color: ${color('white')};
  display: flex;
  gap: ${spacing(2)};
  left: calc(
    50% * (1 - var(--open)) + (var(--panel-padding) + var(--panel-inset)) *
      var(--open)
  );
  opacity: var(--sent-title);
  position: absolute;
  transform: translate(calc(-50% * (1 - var(--open))), 50%);
  white-space: nowrap;
`;

const NewsletterSlot = styled.div`
  align-self: start;
  display: grid;
  grid-area: 1 / 1;
  grid-template-rows: var(--newsletter-track);
  overflow: clip;
`;

const SubmitTarget = styled.span`
  bottom: calc(var(--panel-padding) + var(--submit-height) / 2);
  inset-inline-end: calc(var(--form-width) * 0.32);
  position: absolute;
`;

type CreatorWalkthroughProps = {
  progress?: number;
  stepOffset?: number;
};

function getWalkthroughPosition({
  progress,
  stepOffset,
  autoplay,
  reduced,
}: {
  progress?: number;
  stepOffset: number;
  autoplay: number;
  reduced: boolean;
}) {
  const end = stepOffset + SWIPE_END;

  if (reduced) {
    return end;
  }

  if (isDefined(progress)) {
    return stepOffset + progress;
  }

  const swipeStart = stepOffset === 0 ? 0 : stepOffset - 1 + SWIPE_END;

  return swipeStart + ((end - swipeStart) * autoplay) / STEP_MS;
}

function Scene({ progress, stepOffset = 0 }: CreatorWalkthroughProps) {
  const { i18n } = useLingui();
  const reduced = usePrefersReducedMotion();
  const autoplay = useStepAutoplayTime(
    !isDefined(progress) && !reduced,
    STEP_MS,
  );
  const position = getWalkthroughPosition({
    progress,
    stepOffset,
    autoplay,
    reduced,
  });
  const newsletterExpandedAt = 1.05;
  const open = revealBetween(position, 0.78, newsletterExpandedAt);
  const ledger = revealBetween(position, 1.88, 2.1);

  return (
    <Frame
      aria-hidden
      data-active=""
      data-scrub=""
      style={cssVariableStyle({
        '--form-opacity': 1 - revealBetween(open, 0, 0.4),
        '--sent': Number(position >= 0.68),
        '--open': open,
        '--paper': revealBetween(open, 0.55, 1),
        '--sent-title': 1 - revealBetween(open, 0.28, 0.66),
        '--ledger': ledger,
        '--newsletter-track': `${1 - ledger}fr`,
        '--mail-opacity':
          revealBetween(position, newsletterExpandedAt, 1.16) *
          (1 - revealBetween(ledger, 0, 0.5)),
        '--ledger-opacity': revealBetween(ledger, 0.45, 1),
        '--scrub': `${position * STEP_MS}ms`,
      })}
    >
      <CreatorApplyStepVisual position={position} />
      <Surface>
        <SentTitle>
          <IconCheck size={16} />
          {i18n._(msg`Application sent`)}
        </SentTitle>
        <NewsletterSlot>
          <CreatorLinkStepVisual />
        </NewsletterSlot>
        <CreatorPayoutStepVisual position={position} />
      </Surface>
      <SubmitTarget>
        <StepClickCursor active={!reduced} clickAtMs={0.68 * STEP_MS} />
      </SubmitTarget>
    </Frame>
  );
}

export function CreatorWalkthrough(props: CreatorWalkthroughProps) {
  return (
    <Scene
      key={!isDefined(props.progress) ? props.stepOffset : 'scroll'}
      {...props}
    />
  );
}
