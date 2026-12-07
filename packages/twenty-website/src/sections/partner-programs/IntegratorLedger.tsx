'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Plural, Trans } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { IconCalendar, IconRepeat, IconUsers } from '@tabler/icons-react';
import { type ChangeEvent, type ReactNode, useEffect, useState } from 'react';

import { useAnimatedNumber } from '@/platform/motion';
import { HalftoneModel } from '@/platform/visuals/rigs/HalftoneModel';
import {
  color,
  DURATION,
  EASING,
  FONT_WEIGHT,
  fontFamily,
  fontSize,
  paletteColorNumber,
  radius,
  REDUCED_MOTION,
  semanticColor,
  spacing,
  typeRampDeclarations,
} from '@/tokens';
import { Body } from '@/ui';
import { cssVariableStyle } from '@/ui/css-variable-style';

import { INTEGRATOR_LEDGER } from './integrator-ledger-config';
import { INTEGRATOR_LEVEL_MODELS } from './integrator-level-models';

const READOUT_ENTRANCE_DELAY_MS = 900;
// A plain coin (coin.glb), drawn with the level cards' recipe so the page
// keeps one halftone: blue bands on white, lit per object. The pile holds
// in one pose; its dashes swell under the pointer.
const MONEY_MODEL_SETTINGS = {
  ...INTEGRATOR_LEVEL_MODELS[0].settings,
  // frames the full pile in its stage, whatever the stage's height
  previewDistance: 9,
  // a harder light, so each coin's top and rim part from its neighbours
  lighting: {
    intensity: 2.4,
    fillIntensity: 0.1,
    ambientIntensity: 0.05,
    angleDegrees: 132,
    height: 3.4,
  },
  // the Creators audience models' grain: coarse, crisp dashes
  halftone: {
    variant: 'band' as const,
    scale: 6,
    power: 0.16,
    width: 0.62,
    dashColor: paletteColorNumber('blue'),
    hoverDashColor: paletteColorNumber('blue'),
  },
  animation: {
    ...INTEGRATOR_LEVEL_MODELS[0].settings.animation,
    autoRotateEnabled: false,
    autoWobble: 0,
    followDragEnabled: false,
    hoverHalftoneEnabled: true,
    hoverHalftoneRadius: 0.22,
    hoverHalftonePowerShift: 0.5,
    hoverHalftoneWidthShift: 0.4,
  },
};

// One coin's size in the scene, small enough for the full pile to fit.
const PILE_COIN_SIZE = { scaleTarget: 0.75 };

// The pile: a few stacks of coins standing close, of very different
// heights, the tallest at the back, as coins are stacked on a table. Its
// width stays a few coins; its height is what grows. Positions in coin
// widths (x across, z toward the back).
const PILE_STACKS = [
  { x: -1.3, z: 0.5, height: 6 },
  { x: -0.7, z: -0.45, height: 13 },
  { x: 0.25, z: -0.8, height: 20 },
  { x: 0.05, z: 0.3, height: 12 },
  { x: 1.1, z: 0.15, height: 8 },
] as const;

// A fixed scatter, so the server and the browser draw the same pile.
const scatter = (seed: number): number => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

// Each coin sits a little off the one under it, as a hand-made stack does.
const COIN_OFFSET = 0.04;

// Copies in the order they show: each stack grows in step with its own
// final height, so at any fill the pile keeps its shape, short stacks
// beside tall ones, and only grows taller.
const PILE_PLACEMENTS = PILE_STACKS.flatMap((stack, stackIndex) =>
  Array.from({ length: stack.height }, (_, level) => {
    const seed = stackIndex * 97 + level;

    return {
      share: (level + 0.5) / stack.height,
      x: stack.x + (scatter(seed) - 0.5) * COIN_OFFSET,
      // a coin's box runs a little taller than the coin: close the gap
      y: level * 0.88,
      z: stack.z + (scatter(seed + 1) - 0.5) * COIN_OFFSET,
    };
  }),
)
  .toSorted((a, b) => a.share - b.share)
  .map(({ x, y, z }) => ({ x, y, z }));

const LAST_STOP_INDEX = INTEGRATOR_LEDGER.seatStops.length - 1;
const DEFAULT_STOP_INDEX = INTEGRATOR_LEDGER.seatStops.indexOf(
  INTEGRATOR_LEDGER.defaultSeats,
);

// How much of the pile shows: eased, and never under a quarter, so a small
// book still shows a mound. It follows the thumb, not the seats, which
// grow faster than the track toward its end.
const pileFill = (sliderProgress: number): number =>
  0.25 + 0.75 * sliderProgress ** 0.6;

// The gap between the section's two rows (spacing steps).
const LEDGER_ROW_GAP = 8;
// The gap between the legend, the slider and the seats, and between the
// legend's lines (spacing steps); the slider's height.
const NOTE_GAP = 6;
const BILL_LINE_GAP = 2;
const SLIDER_HEIGHT = 6;

// No frame: the calculator is the section's content, not a widget in it.
const Panel = styled.div`
  position: relative;
  width: 100%;

  & > * + * {
    margin-top: ${spacing(6)};
  }

  /* Wide: the level cards' two columns, at the section's full width, so
     the page keeps one measure. The text on the left, what it is above and
     what you set under it; on the right the pile, standing the full height
     of the text, its total at its foot. */
  @container (min-width: 880px) {
    column-gap: ${spacing(4)};
    display: grid;
    grid-template-areas:
      'intro pile'
      'note pile';
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: ${spacing(LEDGER_ROW_GAP)};

    & > * + * {
      margin-top: 0;
    }
  }

  @keyframes integratorLedgerPanelIn {
    from {
      opacity: 0;
      transform: translateY(${spacing(7)});
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @keyframes integratorLedgerRowIn {
    from {
      opacity: 0;
      transform: translateY(${spacing(3)});
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  animation: integratorLedgerPanelIn 1200ms ${EASING.standard} 250ms both;

  & > * {
    animation: integratorLedgerRowIn 900ms ${EASING.standard} both;
    animation-delay: calc(var(--row, 0) * 90ms + 500ms);
  }

  ${REDUCED_MOTION} {
    animation: none;

    & > * {
      animation: none;
    }
  }
`;

const Stack = styled.div`
  container-type: inline-size;
  position: relative;
  width: 100%;
`;

const IntroArea = styled.div`
  align-self: start;
  grid-area: intro;
`;

// The pile and its total: wide, the full height of the text beside it,
// the pile filling what the total leaves.
const PileArea = styled.div`
  display: flex;
  flex-direction: column;
  grid-area: pile;
`;

// The pile's stage: the camera frames the full pile in it at any height
// (MONEY_MODEL_SETTINGS).
const ModelFrame = styled.div`
  height: ${spacing(80)};
  width: 100%;

  @container (min-width: 880px) {
    flex: 1;
    height: auto;
    min-height: ${spacing(120)};
  }
`;

// The total, centred under the pile it stands for.
const PileTotal = styled.div`
  position: relative;
  text-align: center;
`;

const SettledTotal = styled.span`
  clip: rect(0 0 0 0);
  height: 1px;
  margin: -1px;
  overflow: hidden;
  position: absolute;
  width: 1px;
`;

// What the price rests on, the slider, then the seats you set. Wide, it
// sits at the column's foot: the seats' count level with the total.
const NoteArea = styled.div`
  grid-area: note;

  & > * + * {
    margin-top: ${spacing(NOTE_GAP)};
  }

  @container (min-width: 880px) {
    align-self: end;
  }
`;

// The count and the bill's total share one figure style.
const FigureValue = styled.output`
  ${typeRampDeclarations('headingLg')}
  color: ${semanticColor.ink};
  display: block;
  font-family: ${fontFamily('serif')};
  font-variant-numeric: tabular-nums;
  font-weight: ${FONT_WEIGHT.light};
`;

// A figure's name, right under it (Body, small and muted, inside).
const FigureLabel = styled.label`
  display: block;
`;

// What the price rests on, one short line each. Each line is the level
// cards' perk row: a blue icon in a frame one text line tall, then the text.
const FootnoteLines = styled.ul`
  list-style: none;
  padding: 0;

  & > * + * {
    margin-top: ${spacing(BILL_LINE_GAP)};
  }
`;

const FootnoteRow = styled.li`
  align-items: start;
  column-gap: ${spacing(3)};
  display: grid;
  grid-template-columns: ${spacing(7)} minmax(0, 1fr);
`;

const FootnoteIconFrame = styled.span`
  align-items: center;
  color: ${color('blue')};
  display: flex;
  height: calc(${fontSize(4)} * 1.55);
  justify-content: center;
`;

const FOOTNOTE_ICON_SIZE_PX = 18;

// A legend line's figure: the line's text, in ink rather than muted, as the
// bill set its amounts.
const LegendFigure = styled.span`
  color: ${semanticColor.ink};
  font-variant-numeric: tabular-nums;
`;

const FOOTNOTE_ICONS = {
  seats: IconUsers,
  plan: IconCalendar,
  months: IconRepeat,
} as const;

const Slider = styled.input`
  appearance: none;
  background: linear-gradient(
      to right,
      ${semanticColor.ink} var(--progress),
      ${semanticColor.line} var(--progress)
    )
    center / 100% 2px no-repeat;
  cursor: pointer;
  display: block;
  height: ${spacing(SLIDER_HEIGHT)};
  width: 100%;

  &::-webkit-slider-thumb {
    appearance: none;
    background-color: ${semanticColor.ink};
    border: none;
    border-radius: ${radius(1)};
    box-shadow: 0 0 0 ${spacing(1)} ${semanticColor.line};
    height: ${spacing(4)};
    transition: box-shadow ${DURATION.xxs} ${EASING.gentle};
    width: ${spacing(4)};
  }

  &::-moz-range-thumb {
    background-color: ${semanticColor.ink};
    border: none;
    border-radius: ${radius(1)};
    box-shadow: 0 0 0 ${spacing(1)} ${semanticColor.line};
    height: ${spacing(4)};
    width: ${spacing(4)};
  }

  &:hover::-webkit-slider-thumb,
  &:active::-webkit-slider-thumb {
    box-shadow: 0 0 0 7px ${semanticColor.line};
  }

  &:focus-visible {
    outline: 1px solid ${color('blue')};
    outline-offset: 2px;
  }
`;

type IntegratorLedgerProps = {
  intro: ReactNode;
};

// Seats in, twelve months of commission out.
export function IntegratorLedger({ intro }: IntegratorLedgerProps) {
  const { i18n } = useLingui();
  const [stopIndex, setStopIndex] = useState(DEFAULT_STOP_INDEX);
  const [hasEntered, setHasEntered] = useState(false);
  // The readout counts up once, after the panel has landed.
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setHasEntered(true),
      READOUT_ENTRANCE_DELAY_MS,
    );

    return () => window.clearTimeout(timeoutId);
  }, []);

  const { commissionRate, months, seatPricePerMonth, seatStops } =
    INTEGRATOR_LEDGER;
  const seats = seatStops[stopIndex];
  const commission = Math.round(
    seats * seatPricePerMonth * commissionRate * months,
  );
  const shownCommission = useAnimatedNumber(hasEntered ? commission : 0);
  const sliderProgress = stopIndex / LAST_STOP_INDEX;
  const currency = new Intl.NumberFormat(i18n.locale, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  const shownSeats = new Intl.NumberFormat(i18n.locale).format(seats);

  // What the price rests on: each line leads with the figure it puts into
  // the commission, in ink, and follows the slider.
  const footnoteLines: {
    icon: keyof typeof FOOTNOTE_ICONS;
    text: ReactNode;
  }[] = [
    {
      icon: 'seats',
      text: (
        <Trans>
          <LegendFigure>
            <Plural one="# seat" other="# seats" value={seats} />
          </LegendFigure>{' '}
          on the workspaces you set up
        </Trans>
      ),
    },
    {
      icon: 'plan',
      text: (
        <Trans>
          <LegendFigure>${seatPricePerMonth} a seat a month</LegendFigure> on
          the Organization plan, billed yearly
        </Trans>
      ),
    },
    {
      icon: 'months',
      text: (
        <Trans>
          Paid every month for <LegendFigure>{months} months</LegendFigure>
        </Trans>
      ),
    },
  ];

  const handleSeatsChange = (event: ChangeEvent<HTMLInputElement>) => {
    setStopIndex(Number(event.target.value));
  };

  return (
    <Stack>
      <Panel>
        <IntroArea style={cssVariableStyle({ '--row': 0 })}>{intro}</IntroArea>
        <NoteArea style={cssVariableStyle({ '--row': 1 })}>
          <FootnoteLines>
            {footnoteLines.map(({ icon, text }) => {
              const LineIcon = FOOTNOTE_ICONS[icon];

              return (
                <FootnoteRow key={icon}>
                  <FootnoteIconFrame>
                    <LineIcon aria-hidden size={FOOTNOTE_ICON_SIZE_PX} />
                  </FootnoteIconFrame>
                  <Body as="span" muted size="sm">
                    {text}
                  </Body>
                </FootnoteRow>
              );
            })}
          </FootnoteLines>
          {/* The input runs over the stops, so the screen reader is told
              the seats, not the stop's index. */}
          <Slider
            aria-valuetext={shownSeats}
            id="integrator-ledger-seats"
            max={LAST_STOP_INDEX}
            min={0}
            onChange={handleSeatsChange}
            step={1}
            style={cssVariableStyle({
              '--progress': `${sliderProgress * 100}%`,
            })}
            type="range"
            value={stopIndex}
          />
          <div>
            <FigureLabel htmlFor="integrator-ledger-seats">
              <Body as="span" muted size="sm">
                {i18n._(msg`Seats you bring`)}
              </Body>
            </FigureLabel>
            <FigureValue htmlFor="integrator-ledger-seats">
              {shownSeats}
            </FigureValue>
          </div>
        </NoteArea>
        <PileArea style={cssVariableStyle({ '--row': 2 })}>
          <ModelFrame>
            <HalftoneModel
              geometryOptions={PILE_COIN_SIZE}
              modelUrl="/models/coin.glb"
              settings={MONEY_MODEL_SETTINGS}
              stack={{
                placements: PILE_PLACEMENTS,
                tilt: 0.3,
                visible: Math.round(
                  pileFill(sliderProgress) * PILE_PLACEMENTS.length,
                ),
              }}
            />
          </ModelFrame>
          <PileTotal>
            <Body as="span" muted size="sm">
              {i18n._(msg`Your commission`)}
            </Body>
            <FigureValue htmlFor="integrator-ledger-seats">
              {currency.format(shownCommission)}
            </FigureValue>
            <SettledTotal aria-live="polite">
              {currency.format(commission)}
            </SettledTotal>
          </PileTotal>
        </PileArea>
      </Panel>
    </Stack>
  );
}
