import { useRefetchOnApplicationOperation } from '@/applications/hooks/useRefetchOnApplicationOperation';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsApplicationAccessAddObjectDropdown } from '@/settings/applications/access/components/SettingsApplicationAccessAddObjectDropdown';
import { SettingsApplicationAccessRow } from '@/settings/applications/access/components/SettingsApplicationAccessRow';
import { APPLICATION_ACCESS_COLUMN_KEYS } from '@/settings/applications/access/constants/ApplicationAccessColumnKeys';
import { APPLICATION_ACCESS_COLUMNS } from '@/settings/applications/access/constants/ApplicationAccessColumns';
import { APPLICATION_ACCESS_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/applications/access/constants/ApplicationAccessTableGridTemplateColumns';
import { type ApplicationAccessColumn } from '@/settings/applications/access/types/ApplicationAccessColumn';
import { type ApplicationAccessValues } from '@/settings/applications/access/types/ApplicationAccessValues';
import { getApplicationAccess } from '@/settings/applications/access/utils/getApplicationAccess';
import { toggleApplicationAccessValue } from '@/settings/applications/access/utils/toggleApplicationAccessValue';
import { SettingsApplicationPendingPermissionsSection } from '@/settings/applications/components/SettingsApplicationPendingPermissionsSection';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableFooter } from '@/ui/layout/table/components/TableFooter';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useMutation, useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { useToast } from 'twenty-ui/components/feedback';
import { IconDatabase } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  ApplicationRegistrationSourceType,
  FindOneApplicationDocument,
  type FindOneApplicationQuery,
  GetApplicationGrantRoleDocument,
  PermissionFlagType,
  UpdateApplicationGrantRoleDocument,
  UpsertApplicationGrantObjectPermissionsDocument,
} from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
`;

type SettingsApplicationAccessTabProps = {
  application: NonNullable<FindOneApplicationQuery['findOneApplication']>;
};

const toObjectPermissionInput = (
  objectMetadataId: string,
  values: Partial<ApplicationAccessValues>,
) => ({
  objectMetadataId,
  ...Object.fromEntries(
    APPLICATION_ACCESS_COLUMNS.filter((column) =>
      isDefined(values[column]),
    ).map((column) => [
      APPLICATION_ACCESS_COLUMN_KEYS[column].objectPermission,
      values[column],
    ]),
  ),
});

export const SettingsApplicationAccessTab = ({
  application,
}: SettingsApplicationAccessTabProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { objectMetadataItemsThatCanHavePermission } =
    useObjectMetadataItemsThatCanHavePermission();
  const canManageApplications = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );
  const canManageRoles = useHasPermissionFlag(PermissionFlagType.ROLES);

  const grantRoleId = application.grantRoleId;

  const { data, refetch: refetchGrantRole } = useQuery(
    GetApplicationGrantRoleDocument,
    {
      variables: { id: grantRoleId ?? '' },
      skip: !isDefined(grantRoleId) || !canManageRoles,
      fetchPolicy: 'cache-and-network',
    },
  );

  // An upgrade rewrites the grant on the server, so it is refetched with the application
  useRefetchOnApplicationOperation({
    applicationId: application.id,
    refetch: refetchGrantRole,
  });

  const refetchQueries = [
    {
      query: GetApplicationGrantRoleDocument,
      variables: { id: grantRoleId ?? '' },
    },
    { query: FindOneApplicationDocument, variables: { id: application.id } },
  ];

  const [upsertObjectPermissions] = useMutation(
    UpsertApplicationGrantObjectPermissionsDocument,
    { refetchQueries, awaitRefetchQueries: true },
  );
  const [updateRole] = useMutation(UpdateApplicationGrantRoleDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });

  const grantRole = data?.getRole;

  if (!isDefined(grantRoleId) || !isDefined(grantRole)) {
    return null;
  }

  const isEditable =
    canManageApplications &&
    canManageRoles &&
    application.applicationRegistration?.sourceType !==
      ApplicationRegistrationSourceType.LOCAL;

  const access = getApplicationAccess({
    grantRole,
    requestedPermissions: application.requestedPermissions,
  });

  const objectMetadataItemById = new Map(
    objectMetadataItemsThatCanHavePermission.map((objectMetadataItem) => [
      objectMetadataItem.id,
      objectMetadataItem,
    ]),
  );

  const rows = access.objects.filter(({ objectMetadataId }) =>
    objectMetadataItemById.has(objectMetadataId),
  );

  const addableObjectMetadataItems = objectMetadataItemsThatCanHavePermission
    .filter(
      (objectMetadataItem) =>
        !access.objects.some(
          ({ objectMetadataId }) => objectMetadataId === objectMetadataItem.id,
        ),
    )
    .filter((objectMetadataItem) => !objectMetadataItem.isSystem);

  const runSave = async (save: () => Promise<unknown>) => {
    try {
      await save();
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const saveObjectPermissions = (
    changedObjectMetadataId: string | undefined,
    changedValues: Partial<ApplicationAccessValues> | undefined,
    removedObjectMetadataId?: string,
  ) =>
    runSave(() =>
      upsertObjectPermissions({
        variables: {
          upsertObjectPermissionsInput: {
            roleId: grantRoleId,
            objectPermissions: [
              ...(grantRole.objectPermissions ?? [])
                .filter(
                  ({ objectMetadataId }) =>
                    objectMetadataId !== removedObjectMetadataId,
                )
                .map(({ objectMetadataId }) =>
                  toObjectPermissionInput(
                    objectMetadataId,
                    objectMetadataId === changedObjectMetadataId
                      ? (changedValues ?? {})
                      : {},
                  ),
                ),
              ...(isDefined(changedObjectMetadataId) &&
              !(grantRole.objectPermissions ?? []).some(
                ({ objectMetadataId }) =>
                  objectMetadataId === changedObjectMetadataId,
              )
                ? [
                    toObjectPermissionInput(
                      changedObjectMetadataId,
                      changedValues ?? {},
                    ),
                  ]
                : []),
            ],
          },
        },
      }),
    );

  const handleAllObjectsToggle = (column: ApplicationAccessColumn) => {
    const next = toggleApplicationAccessValue({
      values: access.allObjects.granted,
      requested: access.allObjects.requested,
      column,
    });

    void runSave(() =>
      updateRole({
        variables: {
          updateRoleInput: {
            id: grantRoleId,
            update: Object.fromEntries(
              APPLICATION_ACCESS_COLUMNS.map((accessColumn) => [
                APPLICATION_ACCESS_COLUMN_KEYS[accessColumn].role,
                next[accessColumn],
              ]),
            ),
          },
        },
      }),
    );
  };

  const handleObjectToggle = (
    objectMetadataId: string,
    granted: ApplicationAccessValues,
    requested: ApplicationAccessValues,
    column: ApplicationAccessColumn,
  ) => {
    const next = toggleApplicationAccessValue({
      values: granted,
      requested,
      column,
    });

    void saveObjectPermissions(objectMetadataId, next);
  };

  const handleAddObject = (objectMetadataItem: EnrichedObjectMetadataItem) => {
    void saveObjectPermissions(objectMetadataItem.id, { read: true });
  };

  return (
    <StyledContainer>
      {isDefined(application.pendingPermissions) &&
        isDefined(application.version) && (
          <SettingsApplicationPendingPermissionsSection
            applicationId={application.id}
            version={application.version}
            pendingPermissions={application.pendingPermissions}
          />
        )}
      <Section.Root>
        <Section.Header
          title={t`Records`}
          description={t`What this app can do with records. What the app asks for stays on; you can give it more.`}
        />
        <Table>
          <TableRow
            gridTemplateColumns={APPLICATION_ACCESS_TABLE_GRID_TEMPLATE_COLUMNS}
          >
            <TableHeader>{t`Object`}</TableHeader>
            <TableHeader align="center">{t`Read`}</TableHeader>
            <TableHeader align="center">{t`Create`}</TableHeader>
            <TableHeader align="center">{t`Update`}</TableHeader>
            <TableHeader align="center">{t`Delete`}</TableHeader>
            <TableHeader align="center">{t`Destroy`}</TableHeader>
            <TableHeader />
          </TableRow>
          <TableBody>
            <SettingsApplicationAccessRow
              icon={
                <IconDatabase
                  size={themeCssVariables.icon.size.md}
                  stroke={themeCssVariables.icon.stroke.sm}
                />
              }
              label={t`All objects`}
              granted={access.allObjects.granted}
              requested={access.allObjects.requested}
              isEditable={isEditable}
              onToggle={handleAllObjectsToggle}
            />
            {rows.map(({ objectMetadataId, granted, requested }) => {
              const objectMetadataItem =
                objectMetadataItemById.get(objectMetadataId);

              if (!isDefined(objectMetadataItem)) {
                return null;
              }

              return (
                <SettingsApplicationAccessRow
                  key={objectMetadataId}
                  icon={
                    <ObjectMetadataIcon
                      objectMetadataItem={objectMetadataItem}
                    />
                  }
                  label={objectMetadataItem.labelPlural}
                  granted={granted}
                  requested={requested}
                  isEditable={isEditable}
                  onToggle={(column) =>
                    handleObjectToggle(
                      objectMetadataId,
                      granted,
                      requested,
                      column,
                    )
                  }
                  onRemove={() =>
                    void saveObjectPermissions(
                      undefined,
                      undefined,
                      objectMetadataId,
                    )
                  }
                />
              );
            })}
          </TableBody>
        </Table>
        {isEditable && (
          <TableFooter>
            <SettingsApplicationAccessAddObjectDropdown
              applicationId={application.id}
              objectMetadataItems={addableObjectMetadataItems}
              onAdd={handleAddObject}
            />
          </TableFooter>
        )}
      </Section.Root>
    </StyledContainer>
  );
};
