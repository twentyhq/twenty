'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import { IconWallet } from '@tabler/icons-react';
import { color, FONT_WEIGHT, fontSize, spacing } from '@/tokens';
import { cssVariableStyle } from '@/ui/css-variable-style';
import { STEP_CARD_CHROME } from '../integrator-step-visuals/step-card-chrome';
import { revealBetween } from './reveal-between';

const { PanelHeader, RowValue } = STEP_CARD_CHROME;

const REFERRALS = [
  { team: 'Daybreak', favicon: 'daybreak', seats: 56, paidAt: 1.28 },
  { team: 'Switchyard', favicon: 'switchyard', seats: 93, paidAt: 1.39 },
  { team: 'Folio', favicon: 'folio', seats: 48, paidAt: 1.53 },
  { team: 'Parcel Studio', favicon: 'parcel-studio', seats: 124, paidAt: 1.71 },
  { team: 'Northline', favicon: 'northline', seats: 86, paidAt: 1.92 },
  { team: 'Fieldwork', favicon: 'fieldwork', seats: 34, paidAt: 2.26 },
  { team: 'Aperture', favicon: 'aperture', seats: 75, paidAt: 2.42 },
  { team: 'Margin Press', favicon: 'margin-press', seats: 42, paidAt: 2.56 },
  { team: 'Archway', favicon: 'archway', seats: 63, paidAt: 2.72 },
];

const COMMISSION_PER_SEAT_CENTS = 780;
const VISIBLE_REFERRALS = 3;
const FAVICON_SIZE = 32;
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
const totalSeats = REFERRALS.reduce((sum, referral) => sum + referral.seats, 0);
const firstPoint = 1.16;
const lastPoint = REFERRALS[REFERRALS.length - 1].paidAt;
const credit = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  signDisplay: 'always',
});

const chartPoints = [{ x: 0, y: 58 }];
let cumulativeSeats = 0;
for (const referral of REFERRALS) {
  cumulativeSeats += referral.seats;
  chartPoints.push({
    x: (155 * (referral.paidAt - firstPoint)) / (lastPoint - firstPoint),
    y: 58 - (52 * cumulativeSeats) / totalSeats,
  });
}

const EARNINGS_CURVE = chartPoints.reduce((path, point, index) => {
  if (index === 0) {
    return `M${point.x} ${point.y}`;
  }
  const start = chartPoints[index - 1];
  const third = (point.x - start.x) / 3;
  return `${path} C${start.x + third} ${start.y} ${point.x - third} ${point.y} ${point.x} ${point.y}`;
}, '');

function getCurveHeight(x: number) {
  const endIndex = chartPoints.findIndex((point) => point.x >= x);
  if (endIndex <= 0) {
    return chartPoints[0].y;
  }
  const start = chartPoints[endIndex - 1];
  const end = chartPoints[endIndex];
  const t = (x - start.x) / (end.x - start.x);
  return start.y + (end.y - start.y) * t * t * (3 - 2 * t);
}

const Ledger = styled.div`
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  grid-area: 1 / 1;
  opacity: var(--ledger-opacity);
  padding: var(--panel-padding);
`;

const Balance = styled.div`
  display: grid;
  margin: ${spacing(3)} calc(-1 * var(--panel-padding)) 0 var(--panel-inset);

  & > * + * {
    margin-top: ${spacing(3)};
  }
`;

const BalanceTitle = styled.div`
  color: ${color('silver')};
  font-size: ${fontSize(3.5)};
  margin-bottom: ${spacing(1)};
`;

const Plot = styled.div`
  position: relative;
`;

const Endpoint = styled.span`
  position: absolute;
  left: clamp(3px, var(--tip-x), calc(100% - 3px));
  top: var(--tip-y);
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${color('green')};
  transform: translate(-50%, -50%);
`;

const Trend = styled.svg`
  color: ${color('green')};
  display: block;
  width: 100%;
  height: clamp(${spacing(10)}, 12cqw, ${spacing(20)});
`;

const Figure = styled(RowValue)`
  color: ${color('green')};
  font-size: clamp(${fontSize(8)}, 8cqw, ${fontSize(10)});
  font-weight: ${FONT_WEIGHT.medium};
  font-variant-numeric: tabular-nums;
  line-height: 1;
`;

const Referrals = styled.div`
  --row-height: clamp(${spacing(14)}, 12cqw, ${spacing(20)});
  background: ${color('neutral')};
  color: ${color('black')};
  margin: 0 calc(-1 * var(--panel-padding)) calc(-1 * var(--panel-padding));
  padding-inline: var(--panel-padding);
  padding-top: calc(
    var(--panel-padding) + var(--panel-inset) -
      (var(--row-height) - ${FAVICON_SIZE}px - 1px) / 2
  );
`;

const ReferralRows = styled.div`
  height: calc(${VISIBLE_REFERRALS} * var(--row-height));
  overflow: clip;
`;

const Referral = styled.div`
  align-items: center;
  border-bottom: 1px solid ${color('black-10')};
  display: grid;
  font-size: ${fontSize(3.75)};
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: ${spacing(2)};
  height: ${100 / VISIBLE_REFERRALS}%;
  opacity: var(--reveal);
  padding-inline: var(--panel-inset);
  transform: translateY(calc(-100% * var(--roll)));
  small {
    display: block;
    color: ${color('black-60')};
    font-size: ${fontSize(3)};
  }
  strong {
    color: ${color('black')};
    font-weight: ${FONT_WEIGHT.medium};
    font-variant-numeric: tabular-nums;
  }
`;

export function CreatorPayoutStepVisual({ position }: { position: number }) {
  const { i18n } = useLingui();
  const clients = REFERRALS.map(({ team, favicon, seats, paidAt }) => ({
    team,
    favicon,
    seats,
    reveal: revealBetween(position, paidAt - 0.1, paidAt),
    paid: position >= paidAt,
  }));
  const roll = clients
    .slice(VISIBLE_REFERRALS)
    .reduce((sum, client) => sum + client.reveal, 0);
  const earnedSeats = clients.reduce(
    (sum, client) => sum + (client.paid ? client.seats : 0),
    0,
  );
  const chartProgress = revealBetween(position, firstPoint, lastPoint);
  const tipX = 155 * chartProgress;
  const tipY = getCurveHeight(tipX);
  return (
    <Ledger style={cssVariableStyle({ '--roll': roll })}>
      <PanelHeader>
        <IconWallet size={20} stroke={1.5} />
        {i18n._(msg`Referral earnings`)}
      </PanelHeader>
      <Balance>
        <div>
          <BalanceTitle>{i18n._(msg`Earned`)}</BalanceTitle>
          <Figure>
            {dollars.format((earnedSeats * COMMISSION_PER_SEAT_CENTS) / 100)}
          </Figure>
        </div>
        <Plot>
          <Trend viewBox="0 0 155 58" preserveAspectRatio="none" aria-hidden>
            <path
              d="M0 58H155"
              stroke="currentColor"
              opacity=".18"
              vectorEffect="non-scaling-stroke"
            />
            <g
              style={{ clipPath: `inset(0 ${100 * (1 - chartProgress)}% 0 0)` }}
            >
              <path
                d={`${EARNINGS_CURVE} V58 H0 Z`}
                fill="currentColor"
                fillOpacity={0.16}
              />
              <path
                d={EARNINGS_CURVE}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          </Trend>
          <Endpoint
            aria-hidden
            style={cssVariableStyle({
              '--tip-x': `${chartProgress * 100}%`,
              '--tip-y': `${(tipY / 58) * 100}%`,
            })}
          />
        </Plot>
      </Balance>
      <Referrals>
        <ReferralRows>
          {clients.map((client) => (
            <Referral
              key={client.team}
              style={cssVariableStyle({ '--reveal': client.reveal })}
            >
              <img
                src={`/images/partners/creator-referrals/${client.favicon}.svg`}
                width={FAVICON_SIZE}
                height={FAVICON_SIZE}
                alt=""
              />
              <span>
                {client.team}
                <small>
                  {client.paid
                    ? i18n._(msg`First payment`)
                    : i18n._(msg`Signed up`)}
                </small>
              </span>
              <strong>
                {client.paid
                  ? credit.format(
                      (client.seats * COMMISSION_PER_SEAT_CENTS) / 100,
                    )
                  : '—'}
              </strong>
            </Referral>
          ))}
        </ReferralRows>
      </Referrals>
    </Ledger>
  );
}
