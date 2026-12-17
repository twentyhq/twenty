import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { HERO_COMPOSITION, spacing } from '@/tokens';

import { Body } from './Body';
import { cssVariableStyle } from './css-variable-style';
import { Heading } from './Heading';
import { HeadingPair } from './HeadingPair';
import { ButtonRow } from './ButtonRow';

const Stack = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  text-align: center;
  width: 100%;

  & > * + * {
    margin-top: ${spacing(HERO_COMPOSITION.introGapSpacing)};
  }
`;

const HeadingMeasure = styled.div`
  max-width: ${HERO_COMPOSITION.headingMeasurePx}px;
  width: 100%;
`;

const BodyMeasure = styled.div`
  margin-inline: auto;
  max-width: var(--hero-body-measure);
  text-wrap: pretty;
`;

type HeroIntroProps = {
  actions?: ReactNode;
  body: string;
  bodyMeasurePx: number;
  eyebrow?: ReactNode;
  heading: string;
};

export function HeroIntro({
  actions,
  body,
  bodyMeasurePx,
  eyebrow,
  heading,
}: HeroIntroProps) {
  return (
    <Stack data-halftone-exclude="">
      {eyebrow}
      <HeadingPair>
        <HeadingMeasure>
          <Heading as="h1" size="lg" weight="light">
            {heading}
          </Heading>
        </HeadingMeasure>
        <BodyMeasure
          style={cssVariableStyle({
            '--hero-body-measure': `${bodyMeasurePx}px`,
          })}
        >
          <Body muted size="sm">
            {body}
          </Body>
        </BodyMeasure>
      </HeadingPair>
      {isDefined(actions) && <ButtonRow>{actions}</ButtonRow>}
    </Stack>
  );
}
