import * as React from 'react';

import { isNonEmptyString } from '@sniptt/guards';

import { type LinkType } from '@/ui/field/display/components/SocialLink/LinkType';
import { getDisplayValueByUrlType } from '@/ui/field/display/utils/getDisplayValueByUrlType';
import { RoundedLink } from 'twenty-ui/components/data-display';

type SocialLinkProps = {
  label?: string | null;
  href: string;
  type: LinkType;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
};

export const SocialLink = ({ label, href, onClick, type }: SocialLinkProps) => {
  const displayValue = isNonEmptyString(label)
    ? label
    : (getDisplayValueByUrlType({ type: type, href: href }) ?? href);

  return (
    <RoundedLink href={href} onClick={onClick}>
      {displayValue}
    </RoundedLink>
  );
};
