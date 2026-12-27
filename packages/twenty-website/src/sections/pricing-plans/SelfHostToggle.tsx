'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import { useId } from 'react';

import { type PlansHostingMode } from '@/pricing-state';
import { color, FONT_WEIGHT, fontFamily, fontSize, spacing } from '@/tokens';
import { ToggleSwitch } from '@/ui/ToggleSwitch';

const ToggleRow = styled.div`
  --switch-track: ${color('black-20')};
  align-items: center;
  display: flex;
  white-space: nowrap;
`;

const LabelText = styled.label`
  color: ${color('black-80')};
  cursor: pointer;
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(3.5)};
  font-weight: ${FONT_WEIGHT.regular};
  line-height: 1;
  padding-right: ${spacing(2)};
`;

export function SelfHostToggle({
  hosting,
  onHostingChange,
}: {
  hosting: PlansHostingMode;
  onHostingChange: (hosting: PlansHostingMode) => void;
}) {
  const { i18n } = useLingui();
  const switchId = useId();

  return (
    <ToggleRow>
      <LabelText htmlFor={switchId}>{i18n._(msg`Self-hosting`)}</LabelText>
      <ToggleSwitch
        checked={hosting === 'selfHost'}
        id={switchId}
        onChange={(event) =>
          onHostingChange(event.target.checked ? 'selfHost' : 'cloud')
        }
      />
    </ToggleRow>
  );
}
