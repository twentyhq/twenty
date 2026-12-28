import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { t } from '@lingui/core/macro';
import { resolveApplicationPermissionGrant } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { IconApps } from 'twenty-ui/icon';

const getApplicationPermissionLabel = ({
  applicationName,
  canAccessApplication,
  canAccessAllPermissionFlags,
}: {
  applicationName: string;
  canAccessApplication: boolean;
  canAccessAllPermissionFlags: boolean;
}): string | undefined => {
  if (canAccessApplication && canAccessAllPermissionFlags) {
    return t`Use ${applicationName} with all its permissions`;
  }

  if (canAccessApplication) {
    return t`Use ${applicationName}`;
  }

  if (canAccessAllPermissionFlags) {
    return t`Get all permissions of ${applicationName}`;
  }

  return undefined;
};

export const buildApplicationPermissionSummary = ({
  defaultRole,
  applicationNamesByUniversalIdentifier,
}: {
  defaultRole: Pick<
    PermissionSummaryRole,
    'canAccessAllApplications' | 'applicationPermissions'
  >;
  applicationNamesByUniversalIdentifier: Record<string, string>;
}): PermissionSummaryItem[] => [
  ...(defaultRole.canAccessAllApplications === true
    ? [{ Icon: IconApps, label: t`Use all apps with all their permissions` }]
    : []),
  ...(defaultRole.applicationPermissions ?? []).flatMap(
    (applicationPermission) => {
      const {
        applicationUniversalIdentifier,
        canAccessApplication,
        canAccessAllPermissionFlags,
      } = resolveApplicationPermissionGrant(applicationPermission);

      const label = getApplicationPermissionLabel({
        applicationName:
          applicationNamesByUniversalIdentifier[
            applicationUniversalIdentifier
          ] ?? applicationUniversalIdentifier,
        canAccessApplication,
        canAccessAllPermissionFlags,
      });

      return isDefined(label) ? [{ Icon: IconApps, label }] : [];
    },
  ),
];
