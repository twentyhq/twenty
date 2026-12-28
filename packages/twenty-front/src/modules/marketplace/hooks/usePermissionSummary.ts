import { useApplicationNamesByUniversalIdentifier } from '@/applications/hooks/useApplicationNamesByUniversalIdentifier';
import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { buildPermissionSummaryFromRoleManifest } from '@/marketplace/utils/buildPermissionSummaryFromRoleManifest';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { isDefined } from 'twenty-shared/utils';

export const usePermissionSummary = ({
  role,
  appObjects = [],
}: {
  role: PermissionSummaryRole | null | undefined;
  appObjects?: { universalIdentifier: string }[];
}): PermissionSummaryItem[] => {
  const { objectMetadataItems } = useObjectMetadataItems();
  const applicationNamesByUniversalIdentifier =
    useApplicationNamesByUniversalIdentifier();
  const permissionFlags = useSettingsPermissionFlags();

  if (!isDefined(role)) {
    return [];
  }

  return buildPermissionSummaryFromRoleManifest({
    defaultRole: role,
    permissionFlags,
    objectLabelsByUniversalIdentifier: Object.fromEntries(
      objectMetadataItems.map(({ universalIdentifier, labelPlural }) => [
        universalIdentifier,
        labelPlural,
      ]),
    ),
    applicationNamesByUniversalIdentifier,
    appObjectUniversalIdentifiers: new Set(
      appObjects.map(({ universalIdentifier }) => universalIdentifier),
    ),
  });
};
