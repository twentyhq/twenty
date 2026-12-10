import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { SettingsApplicationAccessAddObjectDropdown } from '@/settings/applications/access/components/SettingsApplicationAccessAddObjectDropdown';
import { SettingsApplicationAccessObjectRow } from '@/settings/applications/access/components/SettingsApplicationAccessObjectRow';
import { type useApplicationAccessDraft } from '@/settings/applications/access/hooks/useApplicationAccessDraft';
import { getNextApplicationAccessOperations } from '@/settings/applications/access/utils/getNextApplicationAccessOperations';
import { SettingsApplicationPendingPermissionsSection } from '@/settings/applications/components/SettingsApplicationPendingPermissionsSection';
import { SettingsRolePermissionsObjectOperationsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOperationsSelect';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableFooter } from '@/ui/layout/table/components/TableFooter';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconDatabase } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { type FindOneApplicationQuery } from '~/generated-metadata/graphql';

const ALL_OBJECTS_SELECT_WIDTH = 312;

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
`;

const StyledOverridesTable = styled.div`
  margin-top: ${themeCssVariables.spacing[4]};
`;

type SettingsApplicationAccessTabProps = {
  application: NonNullable<FindOneApplicationQuery['findOneApplication']>;
  accessDraft: ReturnType<typeof useApplicationAccessDraft>;
};

const toReasons = (
  operations: SettingsRoleObjectPermissionKey[],
  reason: string,
): Partial<Record<SettingsRoleObjectPermissionKey, string>> =>
  Object.fromEntries(operations.map((operation) => [operation, reason]));

export const SettingsApplicationAccessTab = ({
  application,
  accessDraft: {
    access,
    isEditable,
    setAllObjectsOperations,
    setObjectOperations,
    removeObject,
  },
}: SettingsApplicationAccessTabProps) => {
  const { t } = useLingui();
  const { objectMetadataItemsThatCanHavePermission } =
    useObjectMetadataItemsThatCanHavePermission();

  if (!isDefined(access)) {
    return null;
  }

  const objectMetadataItemById = new Map(
    objectMetadataItemsThatCanHavePermission.map((objectMetadataItem) => [
      objectMetadataItem.id,
      objectMetadataItem,
    ]),
  );

  const rows = access.objects
    .filter(({ objectMetadataId }) =>
      objectMetadataItemById.has(objectMetadataId),
    )
    .sort((first, second) =>
      (
        objectMetadataItemById.get(first.objectMetadataId)?.labelPlural ?? ''
      ).localeCompare(
        objectMetadataItemById.get(second.objectMetadataId)?.labelPlural ?? '',
      ),
    );

  const addableObjectMetadataItems = objectMetadataItemsThatCanHavePermission
    .filter(
      (objectMetadataItem) =>
        !access.objects.some(
          ({ objectMetadataId }) => objectMetadataId === objectMetadataItem.id,
        ),
    )
    .filter((objectMetadataItem) => !objectMetadataItem.isSystem);

  const handleAllObjectsChange = (
    nextOperations: SettingsRoleObjectPermissionKey[],
  ) =>
    setAllObjectsOperations(
      getNextApplicationAccessOperations({
        access: access.allObjects,
        nextOperations,
      }),
    );

  const handleAddObject = (objectMetadataItem: EnrichedObjectMetadataItem) =>
    setObjectOperations(objectMetadataItem.id, ['canReadObjectRecords']);

  const allObjectsPendingOperations = access.allObjects.required.filter(
    (operation) => !access.allObjects.granted.includes(operation),
  );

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
          title={t`Objects`}
          description={t`What this app can do with records. What it asks for stays on; you can give it more.`}
        />
        <StyledSettingsSelectGroup controlWidth={ALL_OBJECTS_SELECT_WIDTH}>
          <Card.Root>
            <SettingsOptionCardContentSelect
              Icon={IconDatabase}
              title={t`All objects`}
              description={t`Applies to all objects before overrides`}
            >
              <SettingsRolePermissionsObjectOperationsSelect
                dropdownId={`settings-application-access-all-objects-${application.id}`}
                selectedOperations={access.allObjects.granted}
                onChange={handleAllObjectsChange}
                disabled={!isEditable}
                requiredOperationReasons={toReasons(
                  access.allObjects.required.filter((operation) =>
                    access.allObjects.granted.includes(operation),
                  ),
                  t`Requested by the app`,
                )}
                disabledOperationReasons={toReasons(
                  allObjectsPendingOperations,
                  t`Waiting for an admin to approve`,
                )}
              />
            </SettingsOptionCardContentSelect>
          </Card.Root>
        </StyledSettingsSelectGroup>
        <StyledOverridesTable>
          <Table>
            <TableRow
              gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}
            >
              <TableHeader>{t`Overrides`}</TableHeader>
              <TableHeader>{t`Access`}</TableHeader>
              <TableHeader />
            </TableRow>
            <TableBody>
              {rows.length > 0 ? (
                rows.map(({ objectMetadataId, granted, required }) => {
                  const objectMetadataItem =
                    objectMetadataItemById.get(objectMetadataId);

                  if (!isDefined(objectMetadataItem)) {
                    return null;
                  }

                  return (
                    <SettingsApplicationAccessObjectRow
                      key={objectMetadataId}
                      objectMetadataItem={objectMetadataItem}
                      access={{ granted, required }}
                      isEditable={isEditable}
                      onChange={(operations) =>
                        setObjectOperations(objectMetadataId, operations)
                      }
                      onRemove={() => removeObject(objectMetadataId)}
                    />
                  );
                })
              ) : (
                <TableCell color={themeCssVariables.font.color.tertiary}>
                  {t`Every object follows the all objects access.`}
                </TableCell>
              )}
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
        </StyledOverridesTable>
      </Section.Root>
    </StyledContainer>
  );
};
