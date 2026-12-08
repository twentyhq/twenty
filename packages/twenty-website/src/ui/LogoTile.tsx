import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

import {
  color,
  FONT_WEIGHT,
  fontFamily,
  radius,
  semanticColor,
} from '@/tokens';

import { cssVariableStyle } from './css-variable-style';

const Tile = styled.div`
  align-items: center;
  border-radius: ${radius(2)};
  color: ${semanticColor.ink};
  display: flex;
  flex-shrink: 0;
  font-family: ${fontFamily('serif')};
  font-weight: ${FONT_WEIGHT.light};
  height: var(--logo-tile-size);
  justify-content: center;
  letter-spacing: -0.02em;
  line-height: 1;
  overflow: hidden;
  width: var(--logo-tile-size);

  &[data-surface='glass'] {
    background-color: ${semanticColor.surface};
    box-shadow: inset 0 0 0 1px ${semanticColor.line};
  }

  &[data-surface='neutral'] {
    background-color: ${color('neutral')};
    box-shadow: inset 0 0 0 1px ${semanticColor.line};
  }

  &[data-surface='paper'] {
    background-color: ${color('white')};
    color: ${color('black')};
  }

  &[data-surface='tint'] {
    background-color: color-mix(in srgb, ${semanticColor.ink} 8%, transparent);
  }
`;

type LogoTileProps = {
  children?: ReactNode;
  kind?: string;
  sizePx: number;
  surface: 'glass' | 'neutral' | 'paper' | 'tint';
};

export function LogoTile({ children, kind, sizePx, surface }: LogoTileProps) {
  return (
    <Tile
      aria-hidden
      data-kind={kind}
      data-surface={surface}
      style={cssVariableStyle({
        '--logo-tile-size': `${sizePx}px`,
        fontSize: `${Math.round(sizePx * 0.4)}px`,
      })}
    >
      {children}
    </Tile>
  );
}
