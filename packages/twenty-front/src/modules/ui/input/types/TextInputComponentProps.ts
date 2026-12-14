import { type InputSize } from 'twenty-ui/primitives/input';
import { type ComponentPropsWithRef, type InputHTMLAttributes } from 'react';
import { type IconComponent } from 'twenty-ui/icon';

export type TextInputComponentProps = Omit<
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
  sizeVariant?: InputSize;
  inheritFontStyles?: boolean;
  rightAdornment?: string;
  leftAdornment?: string;
  textClickOutsideId?: string;
  ignorePasswordManagers?: boolean;
};
