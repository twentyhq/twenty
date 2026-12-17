import { styled } from '@linaria/react';

import {
  DURATION,
  EASING,
  fontFamily,
  REDUCED_MOTION,
  semanticColor,
  spacing,
  typeRampDeclarations,
  FOCUS_RING,
} from '@/tokens';

import { ExternalLink } from './ExternalLink';

export const DetailSideLink = styled(ExternalLink)`
  ${typeRampDeclarations('bodySm')}
  align-items: center;
  align-self: flex-start;
  color: ${semanticColor.inkMuted};
  display: inline-flex;
  font-family: ${fontFamily('sans')};
  gap: ${spacing(1.5)};
  overflow-wrap: anywhere;
  text-decoration: none;
  transition: color ${DURATION.xxs} ${EASING.gentle};

  & > svg {
    color: ${semanticColor.inkSubtle};
    flex-shrink: 0;
    transition:
      color ${DURATION.xxs} ${EASING.gentle},
      transform ${DURATION.xs} ${EASING.standard};
  }

  &:hover {
    color: ${semanticColor.ink};
  }

  &:hover > svg {
    color: ${semanticColor.ink};
    transform: translate(2px, -2px);
  }

  &:focus-visible {
    ${FOCUS_RING}
  }

  ${REDUCED_MOTION} {
    transition: none;

    & > svg {
      transition: none;
    }
  }
`;
