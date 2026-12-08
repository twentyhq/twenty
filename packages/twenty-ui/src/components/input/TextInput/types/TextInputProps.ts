import { type ComponentPropsWithRef, type InputHTMLAttributes } from 'react';

import { type IconComponent } from '@ui/icon';

import { type TextInputSize } from './TextInputSize';

export type TextInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange'
> & {
  label?: string;
  hint?: string;
  onChange?: (text: string) => void;
  inputProps?: ComponentPropsWithRef<'input'>;
  fullWidth?: boolean;
  error?: string;
  noErrorHelper?: boolean;
  RightIcon?: IconComponent;
  onRightIconClick?: () => void;
  LeftIcon?: IconComponent;
  autoGrow?: boolean;
  dataTestId?: string;
  sizeVariant?: TextInputSize;
  inheritFontStyles?: boolean;
  rightAdornment?: string;
  leftAdornment?: string;
  textClickOutsideId?: string;
  ignorePasswordManagers?: boolean;
};
