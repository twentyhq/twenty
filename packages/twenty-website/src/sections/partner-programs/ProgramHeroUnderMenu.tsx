'use client';

import { styled } from '@linaria/react';
import { type ReactNode, useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useMenuStyleWriter } from '@/platform/menu-style';
import {
  mediaUp,
  MENU_HEIGHT_PX,
  RHYTHM,
  semanticColor,
  spacing,
} from '@/tokens';

const UnderMenu = styled.div`
  margin-top: -${MENU_HEIGHT_PX}px;

  & > section[data-rhythm] {
    padding-top: calc(${spacing(RHYTHM.hero.top.base)} + ${MENU_HEIGHT_PX}px);

    ${mediaUp('md')} {
      padding-top: calc(${spacing(RHYTHM.hero.top.md)} + ${MENU_HEIGHT_PX}px);
    }
  }
`;

export function ProgramHeroUnderMenu({ children }: { children: ReactNode }) {
  const underMenuRef = useRef<HTMLDivElement>(null);
  const setMenuBackground = useMenuStyleWriter()?.setBackground;

  useEffect(() => {
    if (!isDefined(setMenuBackground)) {
      return;
    }
    const hero = underMenuRef.current?.querySelector('section');
    const surface = isDefined(hero)
      ? getComputedStyle(hero).backgroundColor
      : semanticColor.surface;
    const update = () => {
      const opaque = Math.min(Math.max(window.scrollY / MENU_HEIGHT_PX, 0), 1);
      setMenuBackground(
        opaque === 1
          ? null
          : `color-mix(in srgb, ${surface} ${Math.round(opaque * 100)}%, transparent)`,
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      setMenuBackground(null);
    };
  }, [setMenuBackground]);

  return <UnderMenu ref={underMenuRef}>{children}</UnderMenu>;
}
