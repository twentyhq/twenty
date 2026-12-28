import { registerEnumType } from '@nestjs/graphql';

export enum InstalledApplicationChangeType {
  INSTALL = 'INSTALL',
  UPGRADE = 'UPGRADE',
  UNINSTALL = 'UNINSTALL',
  ENABLE_AUTO_UPGRADE = 'ENABLE_AUTO_UPGRADE',
  DISABLE_AUTO_UPGRADE = 'DISABLE_AUTO_UPGRADE',
}

registerEnumType(InstalledApplicationChangeType, {
  name: 'InstalledApplicationChangeType',
});
