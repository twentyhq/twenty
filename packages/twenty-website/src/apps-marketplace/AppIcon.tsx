'use client';

import { styled } from '@linaria/react';
import { isNonEmptyString } from 'twenty-shared/utils';

import { LogoTile } from '@/ui';

import { type MarketplaceApp } from './marketplace-app';
import { useAppLogoInk } from './use-app-logo-ink';

const Logo = styled.img`
  height: 58%;
  object-fit: contain;
  width: 58%;

  [data-kind='plate'] > & {
    height: 100%;
    object-fit: cover;
    width: 100%;
  }

  [data-kind='unknown'] > & {
    opacity: 0;
  }
`;

type AppIconProps = {
  app: MarketplaceApp;
  sizePx: number;
};

export function AppIcon({ app, sizePx }: AppIconProps) {
  const ink = useAppLogoInk(app.logoUrl);

  const kind = ink?.kind ?? 'unknown';

  return (
    <LogoTile
      kind={kind}
      sizePx={sizePx}
      surface={kind === 'glyph' ? 'neutral' : 'glass'}
    >
      {isNonEmptyString(app.logoUrl) && <Logo alt="" src={app.logoUrl} />}
    </LogoTile>
  );
}
