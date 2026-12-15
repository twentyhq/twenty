import { styled } from '@linaria/react';
import { type ReactNode, useId } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { LocalizedLink } from '@/platform/i18n/LocalizedLink';
import {
  color,
  DURATION,
  EASING,
  FONT_WEIGHT,
  fontFamily,
  radius,
  REDUCED_MOTION,
  semanticColor,
  SHADOW,
  spacing,
  typeRampDeclarations,
  FOCUS_RING_INSET,
} from '@/tokens';

const Card = styled.article`
  background-color: ${color('white')};
  border: 1px solid ${semanticColor.line};
  border-radius: ${radius(2)};
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  position: relative;
  transition:
    border-color ${DURATION.sm} ${EASING.standard},
    box-shadow ${DURATION.sm} ${EASING.standard},
    transform ${DURATION.sm} ${EASING.standard};

  &:is(:hover, :focus-within) {
    border-color: ${semanticColor.lineStrong};
    box-shadow: ${SHADOW.card};
    transform: translateY(-2px);
  }

  ${REDUCED_MOTION} {
    transition: none;

    &:is(:hover, :focus-within) {
      transform: none;
    }
  }
`;

const Cover = styled.div`
  border-bottom: 1px solid ${semanticColor.line};
  height: ${spacing(28)};
  overflow: hidden;
  position: relative;

  &[data-size='md'] {
    height: ${spacing(40)};
  }

  &[data-tone='dark'] {
    background-color: ${color('black')};
  }
`;

const Content = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: ${spacing(4)};
  min-width: 0;
  padding: ${spacing(6)};
`;

const Logo = styled.div`
  align-self: flex-start;
  border-radius: ${radius(2)};
  display: flex;
  margin-top: calc(-1 * (${spacing(6)} + ${spacing(5)}));
  position: relative;

  &[data-ring] {
    box-shadow: 0 0 0 ${spacing(1)} ${color('white')};
  }
`;

const Text = styled.div`
  & > * + * {
    margin-top: ${spacing(1.5)};
  }
`;

const Title = styled.h3`
  ${typeRampDeclarations('headingXs')}
  color: ${semanticColor.ink};
  font-family: ${fontFamily('sans')};
  font-weight: ${FONT_WEIGHT.medium};
`;

const TitleLink = styled(LocalizedLink)`
  color: inherit;
  text-decoration: none;

  &::after {
    content: '';
    inset: 0;
    position: absolute;
  }

  &:focus-visible::after {
    border-radius: ${radius(2)};
    ${FOCUS_RING_INSET}
  }
`;

const Description = styled.p`
  ${typeRampDeclarations('bodySm')}
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  color: ${semanticColor.inkMuted};
  display: -webkit-box;
  font-family: ${fontFamily('sans')};
  overflow: hidden;
  overflow-wrap: anywhere;
`;

type CoverCardProps = {
  children?: ReactNode;
  cover: ReactNode;
  coverSize?: 'sm' | 'md';
  coverTone?: 'light' | 'dark';
  description: string;
  hasLogoRing?: boolean;
  href: string;
  id?: string;
  logo: ReactNode;
  title: string;
};

export function CoverCard({
  children,
  cover,
  coverSize = 'sm',
  coverTone = 'light',
  description,
  hasLogoRing = false,
  href,
  id,
  logo,
  title,
}: CoverCardProps) {
  const headingId = useId();

  return (
    <Card aria-labelledby={headingId} id={id}>
      <Cover aria-hidden data-size={coverSize} data-tone={coverTone}>
        {cover}
      </Cover>
      <Content>
        <Logo data-ring={hasLogoRing ? '' : undefined}>{logo}</Logo>
        <Text>
          <Title id={headingId}>
            <TitleLink href={href}>{title}</TitleLink>
          </Title>
          <Description>{description}</Description>
        </Text>
        {isDefined(children) && children}
      </Content>
    </Card>
  );
}
