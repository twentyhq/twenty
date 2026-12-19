import { useContext } from 'react';

import { IconButton } from '@ui/components/input/IconButton/IconButton';
import { ButtonGroupContext } from '@ui/primitives/input/ButtonGroup/internal/ButtonGroupContext';

import { type LightIconButtonProps } from './types/LightIconButtonProps';

/** @deprecated Use `IconButton` with `variant="ghost"`, `size="sm"` and `emphasis="light"` or `emphasis="subtle"`. */
export const LightIconButton = ({
  emphasis = 'standard',
  size,
  variant,
  ...props
}: LightIconButtonProps) => {
  const buttonGroup = useContext(ButtonGroupContext);

  return (
    <IconButton
      {...props}
      size={size ?? buttonGroup?.size ?? 'sm'}
      variant={variant ?? buttonGroup?.variant ?? 'ghost'}
      emphasis={emphasis === 'subtle' ? 'subtle' : 'light'}
    />
  );
};
