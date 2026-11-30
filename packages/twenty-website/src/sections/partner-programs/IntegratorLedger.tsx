'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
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
  paletteColorNumber,
  radius,
  REDUCED_MOTION,
  semanticColor,
  spacing,
  typeRampDeclarations,
} from '@/tokens';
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
const SCALE_MARKS = [5, 100, 200, 300] as const;

// The gap between the section's two rows, and how far the bill covers the
// pile's foot (spacing steps): less on a phone, where the pile is lower.
const LEDGER_ROW_GAP = 8;
const BILL_OVERLAP = { narrow: 14, wide: 30 } as const;
// The bill's padding, which the note beside it takes too.
const BILL_PADDING = 6;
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

// The seats level with the bill's first line, the footnote with its last:
// the note takes the bill's padding so text lines up with text, not with
// the card's edge. The middle row holds only the slider's track and the
// bill's rule, so the bill keeps its own rhythm.
const NoteArea = styled.div`
  --thumb: 16px;
  display: flex;
  flex-direction: column;
  gap: ${spacing(BILL_ROW_GAP)};
  grid-area: note;

  @container (min-width: 880px) {
    display: grid;
    grid-template-rows: subgrid;
    padding-block: ${spacing(BILL_PADDING)};
    row-gap: ${spacing(BILL_ROW_GAP)};
  }
`;

// The count and the bill's total share one figure style.
const SliderTrack = styled.div`
  position: relative;
`;

// Under the slider: its scale close under the track, the footnote on the
// row's foot, level with the bill's total.
const NoteFoot = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${spacing(4)};
  justify-content: space-between;
`;

const FigureValue = styled.output`
  ${typeRampDeclarations('headingLg')}
  color: ${semanticColor.ink};
  display: block;
  font-family: ${fontFamily('serif')};
  font-variant-numeric: tabular-nums;
  font-weight: ${FONT_WEIGHT.light};
`;

// Where the scale's marks fall, as shares of the track.
const Scale = styled.div`
  ${typeRampDeclarations('bodySm')}
  color: ${semanticColor.inkMuted};
  font-family: ${fontFamily('sans')};
  font-variant-numeric: tabular-nums;
  height: ${spacing(6)};
  /* close under the track: half the rows' gap */
  margin-top: calc(-1 * ${spacing(BILL_ROW_GAP)} / 2);
  position: relative;

  & > span {
    left: calc(var(--thumb) / 2 + var(--share) * (100% - var(--thumb)));
    position: absolute;
    transform: translateX(-50%);
  }

  & > span:first-child {
    transform: translateX(calc(-1 * var(--thumb) / 2));
  }

  & > span:last-child {
    transform: translateX(calc(-100% + var(--thumb) / 2));
  }
`;

// A figure's name, right under it: the bill's line voice.
const FigureLabel = styled.label`
  ${typeRampDeclarations('bodySm')}
  color: ${semanticColor.inkMuted};
  display: block;
  font-family: ${fontFamily('sans')};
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

const BillLines = styled.dl`
  margin: 0;

  & > div {
    display: flex;
    gap: ${spacing(4)};
    justify-content: space-between;
  }

  & > div + div {
    margin-top: ${spacing(2)};
  }

  & dt,
  & dd {
    ${typeRampDeclarations('bodySm')}
    font-family: ${fontFamily('sans')};
    margin: 0;
  }

  & dt {
    color: ${semanticColor.inkMuted};
  }

  & dd {
    color: ${semanticColor.ink};
    font-variant-numeric: tabular-nums;
  }
`;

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

// The same voice as the sum under the figure: both qualify a number.
const Footnote = styled.p`
  ${typeRampDeclarations('bodySm')}
  color: ${semanticColor.inkMuted};
  font-family: ${fontFamily('sans')};
`;

type IntegratorLedgerProps = {
  footnote: string;
  intro: ReactNode;
};

// Seats in, twelve months of commission out.
export function IntegratorLedger({ footnote, intro }: IntegratorLedgerProps) {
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
  const scaleShare = (value: number) =>
    (value - minSeats) / (maxSeats - minSeats);

  return (
    <Stack>
      <Panel>
        <IntroArea style={cssVariableStyle({ '--row': 0 })}>{intro}</IntroArea>
        <NoteArea style={cssVariableStyle({ '--row': 1 })}>
          <div>
            <FigureValue htmlFor="integrator-ledger-seats">{seats}</FigureValue>
            <FigureLabel htmlFor="integrator-ledger-seats">
              {i18n._(msg`Seats you bring`)}
            </FigureLabel>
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
          <NoteFoot>
            <Scale aria-hidden>
              {SCALE_MARKS.map((mark) => (
                <span
                  key={mark}
                  style={cssVariableStyle({ '--share': scaleShare(mark) })}
                >
                  {mark}
                </span>
              ))}
            </Scale>
            <Footnote>
              {i18n._(
                msg`Estimate on the Organization plan at $${seatPricePerMonth} per seat per month, billed yearly.`,
              )}{' '}
              {footnote}
            </Footnote>
          </NoteFoot>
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
              <dt>{i18n._(msg`Seats`)}</dt>
              <dd>{seats}</dd>
            </div>
            <div>
              <dt>{i18n._(msg`Price per seat`)}</dt>
              <dd>{i18n._(msg`$${seatPricePerMonth} a month`)}</dd>
            </div>
            <div>
              <dt>{i18n._(msg`Your share`)}</dt>
              <dd>{Math.round(commissionRate * 100)}%</dd>
            </div>
            <div>
              <dt>{i18n._(msg`Paid for`)}</dt>
              <dd>{i18n._(msg`${months} months`)}</dd>
            </div>
          </BillLines>
          <BillRule />
          <BillTotal>
            <FigureValue aria-live="polite" htmlFor="integrator-ledger-seats">
              {currency.format(shownCommission)}
            </FigureValue>
            <FigureLabel as="span">{i18n._(msg`Your commission`)}</FigureLabel>
          </BillTotal>
        </Bill>
      </Panel>
    </Stack>
  );
}
