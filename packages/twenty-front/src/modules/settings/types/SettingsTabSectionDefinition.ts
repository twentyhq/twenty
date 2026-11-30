import { type MessageDescriptor } from '@lingui/core';
import { type PermissionFlagType } from '~/generated-metadata/graphql';

export type SettingsTabSectionDefinition = {
  id: string;
  title: MessageDescriptor;
  settingsPermission?: PermissionFlagType;
};
