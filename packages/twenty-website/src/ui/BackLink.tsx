'use client';

import { styled } from '@linaria/react';
import { IconArrowLeft } from '@/icons';
import { useRouter } from 'next/navigation';
import { type MouseEvent, type ReactNode } from 'react';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { LocalizedLink } from '@/platform/i18n/LocalizedLink';
import {
  DURATION,
  EASING,
  fontFamily,
  fontSize,
  semanticColor,
  spacing,
} from '@/tokens';

const StyledBackLink = styled(LocalizedLink)`
  align-items: center;
  align-self: flex-start;
  color: ${semanticColor.inkMuted};
  display: inline-flex;
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(4)};
  gap: ${spacing(1)};
  margin-bottom: ${spacing(3)};
  text-decoration: none;
  transition: color ${DURATION.xxs} ${EASING.gentle};

  &:hover {
    color: ${semanticColor.ink};
  }
`;

type NavigationWithEntries = {
  currentEntry?: { index: number } | null;
  entries?: () => { url?: string | null }[];
};

const hasNavigation = (
  target: Window,
): target is Window & { navigation: NavigationWithEntries } =>
  'navigation' in target && isDefined(target.navigation);

const isPreviousEntry = (pathname: string): boolean => {
  if (!hasNavigation(window)) {
    return false;
  }
  const { navigation } = window;
  const currentIndex = navigation.currentEntry?.index;
  if (!isDefined(currentIndex) || !isDefined(navigation.entries)) {
    return false;
  }
  const previousUrl = navigation.entries()[currentIndex - 1]?.url;

  return (
    isNonEmptyString(previousUrl) && new URL(previousUrl).pathname === pathname
  );
};

type BackLinkProps = {
  className?: string;
  href: string;
  children: ReactNode;
};

export function BackLink({ className, href, children }: BackLinkProps) {
  const router = useRouter();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const isPlainClick =
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey;
    if (isPlainClick && isPreviousEntry(event.currentTarget.pathname)) {
      event.preventDefault();
      router.back();
    }
  };

  return (
    <StyledBackLink className={className} href={href} onClick={handleClick}>
      <IconArrowLeft aria-hidden size={16} stroke={1.5} />
      {children}
    </StyledBackLink>
  );
}
