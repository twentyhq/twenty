import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { buildPermissionSummaryFromRoleManifest } from '@/marketplace/utils/buildPermissionSummaryFromRoleManifest';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { SettingsListItemCardContent } from '@/settings/components/SettingsListItemCardContent';
import { buildRoleManifestFromApplicationPendingPermissions } from '@/settings/applications/utils/buildRoleManifestFromApplicationPendingPermissions';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconCheck } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Card } from 'twenty-ui/primitives/surfaces';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  type ApplicationPendingPermissions,
  ApproveApplicationPendingPermissionsDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

type SettingsApplicationPendingPermissionsSectionProps = {
  applicationId: string;
  version?: string | null;
  pendingPermissions?: Omit<ApplicationPendingPermissions, '__typename'> | null;
};

const StyledActions = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  margin-top: ${themeCssVariables.spacing[3]};
`;

export const SettingsApplicationPendingPermissionsSection = ({
  applicationId,
  version,
  pendingPermissions,
}: SettingsApplicationPendingPermissionsSectionProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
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
    buildRoleManifestFromApplicationPendingPermissions(pendingPermissions),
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
    try {
      await approvePendingPermissions({ variables: { applicationId } });
      enqueueToast({ status: 'success', children: t`Permissions approved` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const title = isDefined(version)
    ? t`Version ${version} asks for`
    : t`This version asks for`;

  return (
    <Section.Root>
      <Section.Header
        title={title}
        description={t`The app keeps running with its current access until an admin approves.`}
      />
      <Card.Root fullWidth>
        {permissionItems.map((permissionItem, index) => (
          <SettingsListItemCardContent
            key={permissionItem.label}
            LeftIcon={permissionItem.Icon}
            label={permissionItem.label}
            description={permissionItem.details?.items.join(', ')}
            divider={index < permissionItems.length - 1}
            rightComponent={null}
          />
        ))}
      </Card.Root>
      <StyledActions>
        {canManageApplications && canManageRoles ? (
          <Button
            startIcon={<IconCheck />}
            variant="outline"
            size="sm"
            onClick={handleApprove}
            disabled={isApproving}
          >{t`Approve`}</Button>
        ) : (
          <Text
            size="sm"
            color="tertiary"
          >{t`Ask an admin who can manage apps and roles to approve.`}</Text>
        )}
      </StyledActions>
    </Section.Root>
  );
};
