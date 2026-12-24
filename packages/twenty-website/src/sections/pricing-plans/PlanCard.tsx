'use client';

import { isDefined } from 'twenty-shared/utils';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import NextImage from 'next/image';

import { TalkToUsButton } from '@/contact-cal';
import { useAnimatedNumber } from '@/platform/motion';
import {
  color,
  EASING,
  mediaUp,
  radius,
  REDUCED_MOTION,
  semanticColor,
  spacing,
} from '@/tokens';
import { Body, Button, Heading } from '@/ui';

import {
  PLANS_DATA,
  type PlanPrice,
  type PlansBillingPeriod,
  type PlansTierId,
} from '@/pricing-state/plans-data';
import { FEATURE_TRANSITION_TIMING } from './feature-transition-timing';
import { getPlanCardRowTemplate } from './get-plan-card-row-template';
import { getPlanFeatureKey } from './get-plan-feature-key';
import { PlanFeatureList } from './PlanFeatureList';
import { type PlansHostingMode } from '@/pricing-state';
import { useFeatureTransition } from './use-feature-transition';

const CardShell = styled.div<{ $rowTemplate: string }>`
  background-color: ${color('white')};
  border: 1px solid transparent;
  border-radius: ${radius(2)};
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: ${({ $rowTemplate }) => $rowTemplate};
  height: 100%;
  min-height: 0;
  overflow: hidden;
  padding: ${spacing(4)};
  position: relative;
  transition: grid-template-rows
    ${FEATURE_TRANSITION_TIMING.switchMilliseconds}ms ${EASING.spring};
  z-index: 1;

  &[data-highlighted] {
    border-color: ${color('blue')};
  }

  & > * + * {
    margin-top: ${spacing(4)};
  }

  ${REDUCED_MOTION} {
    transition: none;
  }

  ${mediaUp('md')} {
    grid-row: 1 / -1;
    grid-template-rows: subgrid;
  }
`;

const CardHeader = styled.div<{ $iconWidthPx: number }>`
  flex-shrink: 0;
  padding-right: ${({ $iconWidthPx }) =>
    `calc(${$iconWidthPx}px + ${spacing(3)})`};
  position: relative;
`;

const CardHeaderInfo = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;

  & > * + * {
    margin-top: ${spacing(1)};
  }
`;

// Guards long localized strings where the two cards share the row on desktop.
const titleClassName = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const taglineClassName = css`
  color: ${color('black-60')};
`;

const PriceLine = styled.div`
  align-items: baseline;
  column-gap: ${spacing(1)};
  display: flex;
  flex-wrap: wrap;
  min-width: 0;

  && {
    margin-top: ${spacing(6)};
  }

  ${mediaUp('md')} {
    flex-wrap: nowrap;
    overflow: hidden;
    white-space: nowrap;
  }
`;

const priceSuffixClassName = css`
  color: ${color('black-60')};
  display: block;
  min-width: 0;

  ${mediaUp('md')} {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const featuresClassName = css`
  grid-row: 4 / -2;
`;

const CardRule = styled.div`
  border-top: 1px dotted ${semanticColor.divider};
  flex-shrink: 0;
  height: 0;
  width: 100%;

  && {
    margin-top: ${spacing(6)};
  }
`;

const CardIcon = styled.div<{ $widthPx: number }>`
  border-radius: ${radius(2)};
  height: 80px;
  overflow: hidden;
  position: absolute;
  right: 0;
  top: 0;
  width: ${({ $widthPx }) => `${$widthPx}px`};

  img {
    object-fit: contain;
    object-position: right top;
  }
`;

const CtaRow = styled.div`
  flex-shrink: 0;
  grid-row: -2 / -1;
  width: 100%;

  > * {
    display: flex;
    width: 100%;
  }
`;

const PRICE_NUMBER_FORMATTER = new Intl.NumberFormat('en-US');

function NumericPrice({ price }: { price: PlanPrice }) {
  const { i18n } = useLingui();
  const animatedPriceValue = useAnimatedNumber(price.value);
  return (
    <PriceLine>
      <Heading as="h4" family="sans" size="sm" weight="medium">
        {`${price.prefix}${PRICE_NUMBER_FORMATTER.format(animatedPriceValue)}`}
      </Heading>
      <Body as="span" className={priceSuffixClassName} size="sm">
        {i18n._(price.suffix)}
      </Body>
    </PriceLine>
  );
}

export function PlanCard({
  billing,
  highlighted = false,
  hosting,
  tierId,
}: {
  billing: PlansBillingPeriod;
  highlighted?: boolean;
  hosting: PlansHostingMode;
  tierId: PlansTierId;
}) {
  const { i18n } = useLingui();
  const tier = PLANS_DATA[tierId];
  const cell = tier.cells[hosting][billing];
  const { src: iconSrc, widthPx: iconWidth } = tier.icon.artwork[hosting];
  const href = tier.ctaHref[hosting];
  const variant = highlighted ? 'filled' : 'outlined';
  const { comparisonItemKeys, phase, visibleItems } = useFeatureTransition(
    cell.features,
    getPlanFeatureKey,
  );

  return (
    <CardShell
      $rowTemplate={getPlanCardRowTemplate(cell.features.length)}
      data-highlighted={highlighted ? '' : undefined}
    >
      <CardHeader $iconWidthPx={iconWidth}>
        <CardHeaderInfo>
          <Heading
            as="h3"
            className={titleClassName}
            family="sans"
            size="xs"
            weight="medium"
          >
            {i18n._(tier.heading[hosting])}
          </Heading>
          <Body as="p" className={taglineClassName} size="sm" weight="medium">
            {i18n._(tier.tagline[hosting])}
          </Body>
        </CardHeaderInfo>
        <CardIcon $widthPx={iconWidth}>
          <NextImage
            alt={tier.icon.alt}
            fill
            sizes={`${iconWidth}px`}
            src={iconSrc}
          />
        </CardIcon>
      </CardHeader>

      {cell.price === 'contact' ? (
        <PriceLine>
          <Heading as="h4" family="sans" size="sm" weight="medium">
            {i18n._(msg`Contact us`)}
          </Heading>
        </PriceLine>
      ) : (
        <NumericPrice price={cell.price} />
      )}

      <CardRule />

      <PlanFeatureList
        className={featuresClassName}
        comparisonItemKeys={comparisonItemKeys}
        intro={tier.featuresIntro[hosting]}
        phase={phase}
        visibleFeatures={visibleItems}
      />

      <CtaRow>
        {!isDefined(href) ? (
          <TalkToUsButton label={msg`Contact us`} variant={variant} />
        ) : (
          <Button
            href={href}
            label={i18n._(
              hosting === 'cloud'
                ? msg`Start for free`
                : tierId === 'pro'
                  ? msg`Self-host for free`
                  : msg`Get a license`,
            )}
            variant={variant}
          />
        )}
      </CtaRow>
    </CardShell>
  );
}
