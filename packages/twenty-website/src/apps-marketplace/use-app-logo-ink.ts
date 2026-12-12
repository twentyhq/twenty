'use client';

import { useEffect, useState } from 'react';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { type AppLogoInk, readAppLogoInk } from './app-logo-ink';

type ReadAppLogoInk = {
  logoUrl: string | undefined;
  ink: AppLogoInk;
};

export const useAppLogoInk = (
  logoUrl: string | undefined,
): AppLogoInk | undefined => {
  const [readInk, setReadInk] = useState<ReadAppLogoInk>();

  useEffect(() => {
    let isCurrent = true;

    void (
      isNonEmptyString(logoUrl)
        ? readAppLogoInk(logoUrl)
        : Promise.resolve<AppLogoInk>({ kind: 'glyph', tint: '' })
    ).then((ink) => {
      if (isCurrent) {
        setReadInk({ logoUrl, ink });
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [logoUrl]);

  return isDefined(readInk) && readInk.logoUrl === logoUrl
    ? readInk.ink
    : undefined;
};
