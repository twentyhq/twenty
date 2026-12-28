import { type DeclaredInstalledApplication } from 'src/engine/core-modules/application/types/declared-installed-application.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

export type DeclaredApplicationComparison = DeclaredInstalledApplication & {
  flatApplication: FlatApplication | undefined;
  isOAuthClient: boolean;
  hasExpectedVersion: boolean;
  hasExpectedAutoUpgrade: boolean;
};
