import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';

const STANDARD_PERMISSION_FLAG_DESCRIPTIONS: Record<string, string> = {
  [SystemPermissionFlag.SSO_BYPASS]:
    'Log in with another method when single sign-on is required',
  [SystemPermissionFlag.UPLOAD_FILE]: 'Upload files and attachments',
  [SystemPermissionFlag.DOWNLOAD_FILE]: 'Download files and attachments',
  [SystemPermissionFlag.IMPORT_CSV]: 'Import data from CSV files',
  [SystemPermissionFlag.EXPORT_CSV]: 'Export data to CSV files',
};

export const buildStandardPermissionFlagDescriptionUpdates = ({
  flatPermissionFlagsByUniversalIdentifier,
  now,
}: {
  flatPermissionFlagsByUniversalIdentifier: Partial<
    Record<string, FlatPermissionFlag>
  >;
  now: string;
}): FlatPermissionFlag[] =>
  Object.entries(STANDARD_PERMISSION_FLAG_DESCRIPTIONS).flatMap(
    ([universalIdentifier, description]) => {
      const permissionFlag =
        flatPermissionFlagsByUniversalIdentifier[universalIdentifier];

      if (
        !isDefined(permissionFlag) ||
        permissionFlag.applicationUniversalIdentifier !==
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
        permissionFlag.description === description
      ) {
        return [];
      }

      return [{ ...permissionFlag, description, updatedAt: now }];
    },
  );
