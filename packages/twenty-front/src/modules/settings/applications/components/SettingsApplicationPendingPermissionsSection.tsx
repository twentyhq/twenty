import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { buildPermissionSummaryFromRoleManifest } from '@/marketplace/utils/buildPermissionSummaryFromRoleManifest';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { fromApplicationPendingPermissionsToPermissionSummaryRole } from '@/settings/applications/utils/fromApplicationPendingPermissionsToPermissionSummaryRole';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { Callout, useToast } from 'twenty-ui/components/feedback';
import { IconCheck, IconLock } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  type ApplicationPendingPermissions,
  ApproveApplicationPendingPermissionsDocument,
  FindOneApplicationDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

type SettingsApplicationPendingPermissionsSectionProps = {
  applicationId: string;
  version?: string | null;
  pendingPermissions?: ApplicationPendingPermissions | null;
};

const StyledPermissionList = styled.ul`
  list-style: none;
  margin: 0 0 ${themeCssVariables.spacing[2]};
  padding: 0;
`;

const StyledPermissionLabel = styled.span`
  color: ${themeCssVariables.font.color.secondary};
`;

export const SettingsApplicationPendingPermissionsSection = ({
  applicationId,
  version,
  pendingPermissions,
}: SettingsApplicationPendingPermissionsSectionProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const apolloClient = useApolloClient();
  const { objectMetadataItems } = useObjectMetadataItems();
  const canManageApplications = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );
  const canManageRoles = useHasPermissionFlag(PermissionFlagType.ROLES);
  const [approvePendingPermissions, { loading: isApproving }] = useMutation(
    ApproveApplicationPendingPermissionsDocument,
  );

  if (!isDefined(pendingPermissions)) {
    return null;
  }

  const permissionItems = buildPermissionSummaryFromRoleManifest(
    fromApplicationPendingPermissionsToPermissionSummaryRole(
      pendingPermissions,
    ),
    {
      objectLabelsByUniversalIdentifier: Object.fromEntries(
        objectMetadataItems.map(({ universalIdentifier, labelPlural }) => [
          universalIdentifier,
          labelPlural,
        ]),
      ),
    },
  );

  const handleApprove = async () => {
    if (!isDefined(version)) {
      return;
    }

    try {
      await approvePendingPermissions({
        variables: { applicationId, applicationVersion: version },
      });
      enqueueToast({ status: 'success', children: t`Permissions approved` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
      await apolloClient
        .query({
          query: FindOneApplicationDocument,
          variables: { id: applicationId },
          fetchPolicy: 'network-only',
        })
        .catch(() => undefined);
    }
  };

  const canApprove = canManageApplications && canManageRoles;

  const title = isDefined(version)
    ? t`Version ${version} asks for more access`
    : t`This version asks for more access`;

  return (
    <Callout
      status="warning"
      icon={
        <IconLock size={themeCssVariables.icon.size.md} aria-hidden={true} />
      }
      title={title}
      description={
        <>
          <StyledPermissionList>
            {permissionItems.map((permissionItem) => (
              <li key={permissionItem.label}>
                <StyledPermissionLabel>
                  {permissionItem.label}
                </StyledPermissionLabel>
                {isDefined(permissionItem.details) &&
                  ` · ${permissionItem.details.items.join(', ')}`}
              </li>
            ))}
          </StyledPermissionList>
          {canApprove
            ? t`The app keeps running with its current access until an admin approves.`
            : t`Ask an admin who can manage apps and roles to approve.`}
        </>
      }
      action={
        canApprove ? (
          <Callout.Action
            type="button"
            startIcon={<IconCheck />}
            onClick={handleApprove}
            disabled={isApproving || !isDefined(version)}
          >{t`Approve`}</Callout.Action>
        ) : undefined
      }
      fullWidth
    />
  );
};
