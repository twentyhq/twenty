'use client';

import { isDefined } from 'twenty-shared/utils';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import Image from 'next/image';

import { clampProgress, usePrefersReducedMotion } from '@/platform/motion';
import {
  color,
  DURATION,
  EASING,
  FONT_WEIGHT,
  fontFamily,
  REDUCED_MOTION,
  spacing,
  fontSize,
} from '@/tokens';

import { cssVariableStyle } from '@/ui/css-variable-style';

import { INTEGRATOR_LEDGER } from '../integrator-ledger-config';
import { STEP_CARD_CHROME } from './step-card-chrome';
import { useStepAutoplayTime } from './use-step-autoplay-time';

const { Row, RowLabel, RowValue } = STEP_CARD_CHROME;

const CLIENTS = [
  { name: 'Anthropic', logo: 'anthropic-ivory.svg', seats: 40 },
  { name: 'OpenAI', logo: 'openai-white.svg', seats: 25 },
  { name: 'Google', logo: 'google.svg', seats: 10 },
  { name: 'Linear', logo: 'linear.svg', seats: 20 },
  { name: 'Microsoft', logo: 'microsoft.svg', seats: 15 },
  { name: 'Stripe', logo: 'stripe.webp', seats: 30 },
];

const commissionFor = (seatCount: number) =>
  Math.round(
    seatCount *
      INTEGRATOR_LEDGER.seatPricePerMonth *
      INTEGRATOR_LEDGER.commissionRate,
  );

const ROW_REVEAL_MS = 300;
const ROW_INTERVAL_MS = ROW_REVEAL_MS + 180;
const TIMELINE_MS = (CLIENTS.length - 1) * ROW_INTERVAL_MS + ROW_REVEAL_MS;
const VISIBLE_ROWS = 3;
const SCROLL_COMPLETE_AT = 0.92;

const CommissionContent = styled.div`
  clip-path: inset(100% 0 0 0);
  display: flex;
  flex-direction: column;
  gap: inherit;
  inset: var(--panel-padding);
  padding-top: calc(var(--card-heading-height) + ${spacing(2)});
  position: absolute;
  transition: clip-path ${DURATION.lg} ${EASING.smooth};

  &[data-commission-active] {
    clip-path: inset(0);
  }

  @media (prefers-reduced-motion: no-preference) {
    &[data-scrub] {
      clip-path: inset(0);
      opacity: clamp(0, (var(--commission-open) - 0.45) * 2, 1);
      transition: none;
    }
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

const Total = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${spacing(1)};
  padding: ${spacing(1)} var(--panel-inset) ${spacing(2)};
  text-align: center;
`;

const Figure = styled.span`
  color: ${color('white')};
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(10)};
  font-variant-numeric: tabular-nums;
  font-weight: ${FONT_WEIGHT.medium};
  line-height: 1;
`;

const TotalCaption = styled.span`
  color: ${color('silver')};
  font-size: ${fontSize(3.75)};
  line-height: 1.3;
`;

const ClientList = styled.div`
  --row-border: 1px solid ${color('white-20')};
  align-content: start;
  border-top: var(--row-border);
  display: grid;
  flex: 1;
  grid-auto-rows: calc(100% / ${VISIBLE_ROWS});
  grid-template-columns: max-content minmax(0, 1fr) max-content max-content;
  column-gap: var(--panel-column-gap);
  min-height: 0;
  overflow: clip;
`;

const ClientRow = styled(Row)`
  background: transparent;
  border-bottom: var(--row-border);
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  opacity: var(--row-reveal);
  transform: translateY(
    calc((1 - var(--row-reveal)) * 6px - var(--rolled-rows) * 100%)
  );
`;

const Seats = styled(RowLabel)`
  text-align: right;
`;

const Amount = styled(RowValue)`
  color: ${color('green')};
  font-variant-numeric: tabular-nums;
  text-align: right;
`;

const CompanyLogo = styled(Image)`
  object-fit: contain;
`;

export function CommissionStepVisual({
  active,
  progress,
}: {
  active: boolean;
  progress?: number;
}) {
  const { i18n } = useLingui();
  const usd = new Intl.NumberFormat(i18n.locale, {
    currency: 'USD',
    maximumFractionDigits: 0,
    style: 'currency',
  });
  const reducedMotion = usePrefersReducedMotion();
  const autoplay = active && !isDefined(progress) && !reducedMotion;
  const swipeTime = useStepAutoplayTime(autoplay, TIMELINE_MS);
  const elapsed = reducedMotion
    ? TIMELINE_MS
    : !isDefined(progress)
      ? swipeTime
      : clampProgress(progress / SCROLL_COMPLETE_AT) * TIMELINE_MS;
  const clients = CLIENTS.map((client, index) => ({
    name: client.name,
    logo: client.logo,
    seats: client.seats,
    commission: commissionFor(client.seats),
    reveal: clampProgress((elapsed - index * ROW_INTERVAL_MS) / ROW_REVEAL_MS),
  }));
  const total = clients.reduce(
    (sum, { commission, reveal }) => sum + Math.round(commission * reveal),
    0,
  );
  const rolledRows = clients
    .slice(VISIBLE_ROWS)
    .reduce((sum, client) => sum + client.reveal, 0);

  return (
    <CommissionContent
      data-commission-active={active ? '' : undefined}
      data-scrub={isDefined(progress) ? '' : undefined}
    >
      <Total>
        <Figure>{usd.format(total)}</Figure>
        <TotalCaption>{i18n._(msg`per month`)}</TotalCaption>
      </Total>
      <ClientList style={cssVariableStyle({ '--rolled-rows': rolledRows })}>
        {clients.map(({ name, logo, seats, commission, reveal }) => (
          <ClientRow
            key={name}
            style={cssVariableStyle({ '--row-reveal': reveal })}
          >
            <CompanyLogo
              alt=""
              height={20}
              src={`/images/shared/companies/logos/${logo}`}
              width={20}
            />
            <RowValue>{name}</RowValue>
            <Seats>{i18n._(msg`${seats} seats`)}</Seats>
            <Amount>{usd.format(commission)}</Amount>
          </ClientRow>
        ))}
      </ClientList>
    </CommissionContent>
  );
}
