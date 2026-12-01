'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Plural, Trans } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import {
  IconCalendar,
  IconPercentage,
  IconRepeat,
  IconUsers,
} from '@tabler/icons-react';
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

// The pile: a wide mound of stacks on a honeycomb, tallest in the middle
// and running down to a few coins at the rim, all facing the same way. It
// rises from its ground as the seats grow.
const PILE_RINGS = 2;
const PILE_PEAK = 10;
const PILE_PITCH = 1.2;

// A fixed scatter, so the server and the browser draw the same pile.
const scatter = (seed: number): number => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

const PILE_STACKS = Array.from(
  { length: 2 * PILE_RINGS + 1 },
  (_, rowIndex) => rowIndex - PILE_RINGS,
)
  .flatMap((row) =>
    Array.from(
      { length: 2 * PILE_RINGS + 1 },
      (_, column) => column - PILE_RINGS,
    )
      .filter((column) => Math.abs(row + column) <= PILE_RINGS)
      .map((column, index) => {
        const x = (column + row / 2) * PILE_PITCH;
        const z = row * PILE_PITCH * 0.866;
        const reach = Math.hypot(x, z) / (PILE_RINGS * PILE_PITCH);
        const seed = (row + 7) * 31 + index;

        return {
          height: Math.max(
            1,
            Math.round(
              PILE_PEAK * Math.sqrt(1 - 0.85 * reach ** 2) +
                (scatter(seed) - 0.5) * 2,
            ),
          ),
          x: x + (scatter(seed + 1) - 0.5) * 0.2,
          z: z + (scatter(seed + 2) - 0.5) * 0.2,
        };
      }),
  )
  // centre first, so each layer spreads out from the middle
  .toSorted((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));

// Copies in the order they show: a layer across every stack, then the next
// one up, so the mound rises as a whole.
const PILE_PLACEMENTS = Array.from(
  { length: Math.max(...PILE_STACKS.map((stack) => stack.height)) },
  (_, level) =>
    PILE_STACKS.filter((stack) => level < stack.height).map((stack) => ({
      x: stack.x,
      // a coin's box runs a little taller than the coin: close the gap
      y: level * 0.88,
      z: stack.z,
    })),
).flat();

// How much of the pile shows: eased, and never under a quarter, so a small
// book still shows a mound and the pile visibly rises with the seats.
const pileFill = (seats: number): number => {
  const { minSeats, maxSeats } = INTEGRATOR_LEDGER;
  const seatProgress = (seats - minSeats) / (maxSeats - minSeats);

  return 0.25 + 0.75 * seatProgress ** 0.6;
};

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
      transform: translateY(28px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @keyframes integratorLedgerRowIn {
    from {
      opacity: 0;
      transform: translateY(12px);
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
  height: 320px;
  width: 100%;

  @container (min-width: 880px) {
    flex: 1;
    height: auto;
    min-height: 480px;
  }
`;

// The total, centred under the pile it stands for.
const PileTotal = styled.div`
  text-align: center;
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
  share: IconPercentage,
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
    box-shadow: 0 0 0 4px ${semanticColor.line};
    height: 16px;
    transition: box-shadow ${DURATION.xxs} ${EASING.gentle};
    width: 16px;
  }

  &::-moz-range-thumb {
    background-color: ${semanticColor.ink};
    border: none;
    border-radius: ${radius(1)};
    box-shadow: 0 0 0 4px ${semanticColor.line};
    height: 16px;
    width: 16px;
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
  const [seats, setSeats] = useState(INTEGRATOR_LEDGER.defaultSeats);
  const [hasEntered, setHasEntered] = useState(false);
  // The readout counts up once, after the panel has landed.
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setHasEntered(true),
      READOUT_ENTRANCE_DELAY_MS,
    );

    return () => window.clearTimeout(timeoutId);
  }, []);

  const { commissionRate, months, seatPricePerMonth, minSeats, maxSeats } =
    INTEGRATOR_LEDGER;
  const commission = Math.round(
    seats * seatPricePerMonth * commissionRate * months,
  );
  const shownCommission = useAnimatedNumber(hasEntered ? commission : 0);
  const seatProgress = (seats - minSeats) / (maxSeats - minSeats);
  const sharePercent = Math.round(commissionRate * 100);
  const currency = new Intl.NumberFormat(i18n.locale, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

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
      icon: 'share',
      text: (
        <Trans>
          <LegendFigure>{sharePercent}%</LegendFigure> to you, on Organization
          and Enterprise plans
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
    setSeats(Number(event.target.value));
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
          <Slider
            id="integrator-ledger-seats"
            max={maxSeats}
            min={minSeats}
            onChange={handleSeatsChange}
            step={INTEGRATOR_LEDGER.seatStep}
            style={cssVariableStyle({
              '--progress': `${seatProgress * 100}%`,
            })}
            type="range"
            value={seats}
          />
          <div>
            <FigureLabel htmlFor="integrator-ledger-seats">
              <Body as="span" muted size="sm">
                {i18n._(msg`Seats you bring`)}
              </Body>
            </FigureLabel>
            <FigureValue htmlFor="integrator-ledger-seats">{seats}</FigureValue>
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
                visible: Math.round(pileFill(seats) * PILE_PLACEMENTS.length),
              }}
            />
          </ModelFrame>
          <PileTotal>
            <Body as="span" muted size="sm">
              {i18n._(msg`Your commission`)}
            </Body>
            <FigureValue aria-live="polite" htmlFor="integrator-ledger-seats">
              {currency.format(shownCommission)}
            </FigureValue>
          </PileTotal>
        </PileArea>
      </Panel>
    </Stack>
  );
}
