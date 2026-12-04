import { type MessageDescriptor } from '@lingui/core';

export type SettingsSectionDefinition = {
  label: MessageDescriptor;
  keywords?: readonly MessageDescriptor[];
};
