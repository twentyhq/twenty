'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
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
  mediaUp,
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
  // 11 at a 460px frame, brought in with the frame's height (400px)
  previewDistance: 9.6,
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

// The pile: a mound of stacks on a honeycomb, tallest in the middle and
// running down to single coins at the rim, all coins facing the same way.
const PILE_RINGS = 2;
const PILE_PEAK = 5;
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
              PILE_PEAK * Math.sqrt(1 - reach ** 2) + scatter(seed) * 0.9,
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

// How much of the pile shows: eased so a small book still shows a few.
const pileFill = (seats: number): number => {
  const { minSeats, maxSeats } = INTEGRATOR_LEDGER;
  const seatProgress = (seats - minSeats) / (maxSeats - minSeats);

  return 0.1 + 0.9 * seatProgress ** 0.6;
};

// The gap between the section's two rows, and how far the bill covers the
// pile's foot (spacing steps): less on a phone, where the pile is lower.
const LEDGER_ROW_GAP = 8;
const BILL_OVERLAP = { narrow: 14, wide: 30 } as const;
// The bill's padding, which the note beside it takes too.
const BILL_PADDING = 6;
// The gap between the bill's lines, which the footnote's lines take too.
const BILL_LINE_GAP = 2;
// The bill's width (spacing steps): 400px, a note's measure.
const BILL_WIDTH = 100;
// The gap between the rows the bill and the seats share, and the slider's
// height, whose middle is its track (spacing steps).
const BILL_ROW_GAP = 6;
const SLIDER_HEIGHT = 6;

// No frame: the calculator is the section's content, not a widget in it.
const Panel = styled.div`
  position: relative;
  width: 100%;

  & > * + * {
    margin-top: ${spacing(6)};
  }

  /* Wide: the level cards' two columns, at the section's full width, so
     the page keeps one measure. What it is faces the coins; what you set
     faces the bill laid on them, on three rows they share (subgrid): the
     count with the bill's lines, the slider's track with its rule, the
     footnote with its total. */
  @container (min-width: 880px) {
    column-gap: ${spacing(4)};
    display: grid;
    grid-template-areas:
      'intro model'
      'note readout'
      'note readout'
      'note readout';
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

  @keyframes integratorLedgerColumnIn {
    from {
      clip-path: inset(100% 0 0 0);
    }

    to {
      clip-path: inset(0 0 0 0);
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

// As tall as the full pile. The camera comes closer in the same ratio
// (MONEY_MODEL_SETTINGS), so the coins keep their size. Wide, its foot
// hangs into the next row, behind the bill, by the bill's overlap.
const ModelFrame = styled.div`
  grid-area: model;
  height: 235px;
  width: 100%;

  ${mediaUp('md')} {
    height: 400px;
  }

  @container (min-width: 880px) {
    margin-bottom: calc(
      -1 * (${spacing(LEDGER_ROW_GAP)} + ${spacing(BILL_OVERLAP.wide)})
    );
  }
`;

// Wide, the seats answer the bill row for row: the footnote (what the
// price is) beside its lines, line for line; the slider's
// track level with its rule; the count and its name beside the total and
// its name, in the same figure style. On a phone they read in their own
// order: count, slider, footnote. The note takes the bill's padding so
// text lines up with text, not with the card's edge.
const NoteArea = styled.div`
  grid-area: note;

  & > * + * {
    margin-top: ${spacing(BILL_ROW_GAP)};
  }

  @container (min-width: 880px) {
    display: grid;
    grid-template-rows: subgrid;
    padding-block: ${spacing(BILL_PADDING)};
    row-gap: ${spacing(BILL_ROW_GAP)};

    & > * + * {
      margin-top: 0;
    }

    & > :first-child {
      align-self: end;
      grid-row: 3;
    }

    & > :last-child {
      align-self: end;
      grid-row: 1;
    }
  }
`;

// The count and the bill's total share one figure style.
const SliderTrack = styled.div`
  position: relative;
`;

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

// The commission as a bill: the level cards' card (radius), on the grey
// the light section's cards take, its lines over the level cards' dotted
// rule, the total last.
const Bill = styled.div`
  background-color: ${color('white')};
  border: 1px solid ${semanticColor.line};
  border-radius: ${radius(2)};
  grid-area: readout;
  /* a note's width, so each line reads across; centred in its column, under
     the pile it lies on, clear of the slider beside it */
  justify-self: center;
  max-width: ${spacing(BILL_WIDTH)};
  width: 100%;
  /* laid over the pile's last row, as a note on a pile of coins */
  margin-top: calc(-1 * ${spacing(BILL_OVERLAP.narrow)});
  padding: ${spacing(BILL_PADDING)};
  position: relative;
  /* over the coins' canvas */
  z-index: 1;

  /* wide, the pile's frame hangs into the bill's rows instead, and the
     bill takes the rows it shares with the seats */
  @container (min-width: 880px) {
    display: grid;
    grid-template-rows: subgrid;
    margin-top: 0;
    row-gap: ${spacing(BILL_ROW_GAP)};

    & > :last-child {
      align-self: end;
    }
  }
`;

// Each line a label and its amount, set in the DS's Body.
const BillLines = styled.dl`
  & > div {
    display: flex;
    gap: ${spacing(4)};
    justify-content: space-between;
  }

  & > div + div {
    margin-top: ${spacing(BILL_LINE_GAP)};
  }

  & dd {
    font-variant-numeric: tabular-nums;
  }
`;

// The bill's legend, one short line per bill line and in the bill's line
// gap, so each line faces one of the bill's. Each line is the level cards'
// perk row: a blue icon in a frame one text line tall, then the text.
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

// Each legend line's icon, by the bill line it explains. Keys, not
// components, since the section that writes the lines renders on the
// server.
const FOOTNOTE_ICONS = {
  seats: IconUsers,
  plan: IconCalendar,
  share: IconPercentage,
  months: IconRepeat,
} as const;

// Wide, the rule shares its row with the slider: it sits at the track's
// height, half the slider's, so the two lines run level.
const BillRule = styled.div`
  border-top: 1px dotted ${semanticColor.divider};
  margin-block: ${spacing(BILL_ROW_GAP)};

  @container (min-width: 880px) {
    align-self: start;
    margin-block: calc(${spacing(SLIDER_HEIGHT)} / 2) 0;
  }
`;

// The total, centred on the bill, under the pile it sits on.
const BillTotal = styled.div`
  text-align: center;
`;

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
  // the bill's legend: one short line per line of the bill, set beside it
  footnoteLines: readonly {
    icon: keyof typeof FOOTNOTE_ICONS;
    text: string;
  }[];
  intro: ReactNode;
};

// Seats in, twelve months of commission out.
export function IntegratorLedger({
  footnoteLines,
  intro,
}: IntegratorLedgerProps) {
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
  const currency = new Intl.NumberFormat(i18n.locale, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  const handleSeatsChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSeats(Number(event.target.value));
  };

  return (
    <Stack>
      <Panel>
        <IntroArea style={cssVariableStyle({ '--row': 0 })}>{intro}</IntroArea>
        <NoteArea style={cssVariableStyle({ '--row': 1 })}>
          <div>
            <FigureLabel htmlFor="integrator-ledger-seats">
              <Body as="span" muted size="sm">
                {i18n._(msg`Seats you bring`)}
              </Body>
            </FigureLabel>
            <FigureValue htmlFor="integrator-ledger-seats">{seats}</FigureValue>
          </div>
          <SliderTrack>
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
          </SliderTrack>
          <FootnoteLines>
            {footnoteLines.map(({ icon, text }) => {
              const LineIcon = FOOTNOTE_ICONS[icon];

              return (
                <FootnoteRow key={text}>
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
        </NoteArea>
        <ModelFrame style={cssVariableStyle({ '--row': 2 })}>
          <HalftoneModel
            geometryOptions={PILE_COIN_SIZE}
            modelUrl="/models/coin.glb"
            settings={MONEY_MODEL_SETTINGS}
            stack={{
              placements: PILE_PLACEMENTS,
              tilt: 0.5,
              visible: Math.round(pileFill(seats) * PILE_PLACEMENTS.length),
            }}
          />
        </ModelFrame>
        <Bill style={cssVariableStyle({ '--row': 3 })}>
          <BillLines>
            <div>
              <dt>
                <Body as="span" muted size="sm">
                  {i18n._(msg`Seats`)}
                </Body>
              </dt>
              <dd>
                <Body as="span" size="sm">
                  {seats}
                </Body>
              </dd>
            </div>
            <div>
              <dt>
                <Body as="span" muted size="sm">
                  {i18n._(msg`Price per seat`)}
                </Body>
              </dt>
              <dd>
                <Body as="span" size="sm">
                  {i18n._(msg`$${seatPricePerMonth} a month`)}
                </Body>
              </dd>
            </div>
            <div>
              <dt>
                <Body as="span" muted size="sm">
                  {i18n._(msg`Your share`)}
                </Body>
              </dt>
              <dd>
                <Body as="span" size="sm">
                  {Math.round(commissionRate * 100)}%
                </Body>
              </dd>
            </div>
            <div>
              <dt>
                <Body as="span" muted size="sm">
                  {i18n._(msg`Paid for`)}
                </Body>
              </dt>
              <dd>
                <Body as="span" size="sm">
                  {i18n._(msg`${months} months`)}
                </Body>
              </dd>
            </div>
          </BillLines>
          <BillRule />
          <BillTotal>
            <Body as="span" muted size="sm">
              {i18n._(msg`Your commission`)}
            </Body>
            <FigureValue aria-live="polite" htmlFor="integrator-ledger-seats">
              {currency.format(shownCommission)}
            </FigureValue>
          </BillTotal>
        </Bill>
      </Panel>
    </Stack>
  );
}
