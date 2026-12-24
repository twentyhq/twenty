'use client';

import { styled } from '@linaria/react';
import type { ChangeEventHandler } from 'react';

import { color, SHADOW } from '@/tokens';

const Toggle = styled.label`
  display: block;
  flex-shrink: 0;
  height: 18px;
  position: relative;
  width: 28px;
`;

const ToggleInput = styled.input`
  cursor: pointer;
  height: 100%;
  inset: 0;
  opacity: 0;
  position: absolute;
  width: 100%;

  &:focus-visible + span {
    outline: 2px solid ${color('blue')};
    outline-offset: 2px;
  }

  &:checked + span {
    background: ${color('blue')};
  }

  &:checked + span::after {
    transform: translateX(12px);
  }
`;

const ToggleTrack = styled.span`
  background: var(--switch-track);
  border-radius: 999px;
  pointer-events: none;
  inset: 0;
  position: absolute;
  transition: background 0.2s ease;

  &::after {
    background: ${color('white')};
    border-radius: 50%;
    box-shadow: ${SHADOW.switchThumb};
    content: '';
    height: 12px;
    left: 2px;
    position: absolute;
    top: 3px;
    transition: transform 0.2s ease;
    width: 12px;
  }
`;

type ToggleSwitchProps = {
  ariaLabelledBy?: string;
  checked: boolean;
  id?: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
};

export function ToggleSwitch({
  ariaLabelledBy,
  checked,
  id,
  onChange,
}: ToggleSwitchProps) {
  return (
    <Toggle>
      <ToggleInput
        aria-labelledby={ariaLabelledBy}
        checked={checked}
        id={id}
        onChange={onChange}
        role="switch"
        type="checkbox"
      />
      <ToggleTrack />
    </Toggle>
  );
}
