import { styled } from '@linaria/react';

import { isSafeHttpUrl } from '@/partners-marketplace/is-safe-http-url';
import { LogoTile } from '@/ui';

const MarkImage = styled.img`
  display: block;
  height: 100%;
  object-fit: contain;
  width: 100%;
`;

const pickInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
};

const isRenderableMark = (url: string): boolean =>
  isSafeHttpUrl(url) || url.startsWith('data:image/');

type PartnerMarkProps = {
  markUrl: string;
  name: string;
  sizePx: number;
};
export function PartnerMark({ markUrl, name, sizePx }: PartnerMarkProps) {
  const hasImage = isRenderableMark(markUrl);

  return (
    <LogoTile sizePx={sizePx} surface={hasImage ? 'paper' : 'tint'}>
      {hasImage ? (
        <MarkImage alt="" loading="lazy" src={markUrl} />
      ) : (
        pickInitials(name)
      )}
    </LogoTile>
  );
}
