'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';

import { useContactCalModal } from './use-contact-cal-modal';
import {
  FOCUS_RING,
  FONT_WEIGHT,
  fontFamily,
  fontSize,
  radius,
  semanticColor,
  spacing,
} from '@/tokens';

const Badge = styled.button`
  background-color: color-mix(in srgb, ${semanticColor.line} 60%, transparent);
  border: 1px solid ${semanticColor.line};
  border-radius: ${radius(12)};
  color: ${semanticColor.ink};
  cursor: pointer;
  display: inline-grid;
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(3)};
  font-weight: ${FONT_WEIGHT.medium};
  line-height: 1.5;
  padding: ${spacing(0.5)} ${spacing(2)};
  place-items: center;
  width: fit-content;

  & > span {
    grid-area: 1 / 1;
  }

  & > span:last-child {
    visibility: hidden;
  }

  &:hover,
  &:focus-visible {
    border-color: ${semanticColor.inkSubtle};

    & > span:first-child {
      visibility: hidden;
    }

    & > span:last-child {
      visibility: visible;
    }
  }

  &:focus-visible {
    ${FOCUS_RING}
  }
`;

export function PaidAddOnBadge() {
  const { i18n } = useLingui();
  const { openContactCalModal } = useContactCalModal();

  return (
    <Badge
      aria-haspopup="dialog"
      aria-label={i18n._(msg`Paid add-on — Contact us`)}
      onClick={openContactCalModal}
      type="button"
    >
      <span>{i18n._(msg`Paid add-on`)}</span>
      <span>{i18n._(msg`Contact us`)}</span>
    </Badge>
  );
}
