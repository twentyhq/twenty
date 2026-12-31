import { type MessageDescriptor } from '@lingui/core';
import { type IconComponent } from 'twenty-ui/icon';

export type SharingAccessLevels<TAccessLevel extends string> = {
  options: {
    value: TAccessLevel;
    label: MessageDescriptor;
    Icon: IconComponent;
  }[];
  defaultValue: TAccessLevel;
  // The only level that can go to everyone, whose access then follows their role
  everyoneValue: TAccessLevel;
};
