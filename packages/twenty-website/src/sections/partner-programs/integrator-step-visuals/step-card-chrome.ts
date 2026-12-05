import { styled } from '@linaria/react';

import {
  color,
  FONT_WEIGHT,
  fontFamily,
  DURATION,
  spacing,
  radius,
  fontSize,
} from '@/tokens';
import { cssVariableStyle } from '@/ui/css-variable-style';

const Stage = styled.div`
  align-items: flex-end;
  container-type: inline-size;
  display: flex;
  font-family: ${fontFamily('sans')};
  height: 100%;
  justify-content: flex-end;
  opacity: 0.7;
  transition: opacity ${DURATION.md};
  width: 100%;

  &[data-active] {
    opacity: 1;
  }

  &[data-scrub] * {
    animation-play-state: paused !important;
  }
`;

// Each animated element starts at its own --d in a step's timeline. Scrubbed,
// --scrub moves the playhead: a paused animation whose delay is negative sits
// that far into its run, like HomeStepper's Lottie frame follows the scroll.
const timelineDelay = 'calc(var(--d, 0ms) - var(--scrub, 0ms))';

// The timeline is done once the reader is three quarters through the step,
// so the finished card holds for the rest of it.
const SCRUB_COMPLETE_AT = 0.75;

// Where the playhead sits in a timeline for a given scroll progress.
const scrubTime = (progress: number, timelineMs: number) =>
  Math.round(Math.min(1, progress / SCRUB_COMPLETE_AT) * timelineMs);

const scrub = (progress: number | undefined, timelineMs: number) =>
  progress === undefined
    ? {}
    : {
        'data-scrub': '',
        style: cssVariableStyle({
          '--scrub': `${scrubTime(progress, timelineMs)}ms`,
        }),
      };

const Panel = styled.div`
  --panel-padding: clamp(${spacing(2)}, 3cqw, ${spacing(5)});
  --panel-inset: ${spacing(2)};
  --panel-icon-width: ${spacing(5)};
  --panel-column-gap: ${spacing(2)};
  --panel-text-inset: calc(
    var(--panel-inset) + var(--panel-icon-width) + var(--panel-column-gap)
  );

  background: ${color('black')};
  border-radius: ${radius(5)} 0 0 0;
  display: flex;
  flex-direction: column;
  gap: ${spacing(2)};
  min-height: 81%;
  padding: var(--panel-padding);
  width: 77%;

  @container (max-width: 380px) {
    width: calc(100% - ${spacing(4)});
  }
`;

const PanelHeader = styled.div`
  align-items: center;
  color: ${color('white')};
  column-gap: var(--panel-column-gap);
  display: grid;
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(4.5)};
  font-weight: ${FONT_WEIGHT.medium};
  grid-template-columns: var(--panel-icon-width) minmax(0, 1fr) auto;
  padding: ${spacing(2.5)} var(--panel-inset) ${spacing(2)};

  > :first-child {
    justify-self: center;
  }
`;

const Row = styled.div`
  align-items: center;
  background: ${color('charcoal')};
  display: grid;
  gap: var(--panel-column-gap);
  grid-template-columns: var(--panel-icon-width) minmax(0, 1fr);
  padding: ${spacing(3.5)} var(--panel-inset);
`;

const RowLabel = styled.span`
  color: ${color('silver')};
  font-family: ${fontFamily('mono')};
  font-size: ${fontSize(3.25)};
  letter-spacing: 0.04em;
  text-transform: uppercase;
`;

const RowValue = styled.span`
  color: ${color('white')};
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(3.75)};
`;

// A quiet line under the rows: a rule, a total, a footnote.
const PanelNote = styled.span`
  color: ${color('silver')};
  font-family: ${fontFamily('mono')};
  font-size: ${fontSize(3)};
  letter-spacing: 0.04em;
  opacity: 0.7;
  padding: ${spacing(1.5)} ${spacing(2)} ${spacing(1)};
  text-transform: uppercase;
`;

export const STEP_CARD_CHROME = {
  Panel,
  PanelNote,
  PanelHeader,
  Row,
  RowLabel,
  RowValue,
  scrub,
  scrubTime,
  timelineDelay,
  Stage,
};
