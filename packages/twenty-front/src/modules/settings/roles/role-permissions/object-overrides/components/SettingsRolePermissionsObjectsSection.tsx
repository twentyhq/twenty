import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { useAdvancedObjectDefaultPermissions } from '@/settings/roles/role-permissions/object-overrides/hooks/useAdvancedObjectDefaultPermissions';
import { SettingsRolePermissionsAddObjectDropdown } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsAddObjectDropdown';
import { SettingsRolePermissionsObjectsFilterDropdown } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectsFilterDropdown';
import { SettingsRolePermissionsAllObjectsCard } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsAllObjectsCard';
import { SettingsRolePermissionsObjectOverrideRow } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOverrideRow';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { getRequiredObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRequiredObjectOperations';
import { isObjectRequestedByApplication } from '@/settings/roles/role-permissions/object-overrides/utils/isObjectRequestedByApplication';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { Table } from '@/ui/layout/table/components/Table';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableFooter } from '@/ui/layout/table/components/TableFooter';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { SearchInput } from 'twenty-ui/components/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { normalizeSearchText } from 'twenty-ui/utilities';

const StyledOverridesTable = styled.div`
  margin-top: ${themeCssVariables.spacing[4]};
`;

const StyledSearchContainer = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

type SettingsRolePermissionsObjectsSectionProps = {
  roleId: string;
  isEditable: boolean;
  applicationGrantConstraints?: ApplicationGrantConstraints;
  description?: string;
};

export const SettingsRolePermissionsObjectsSection = ({
  roleId,
  isEditable,
  applicationGrantConstraints,
  description,
}: SettingsRolePermissionsObjectsSectionProps) => {
  const { t } = useLingui();

  const [searchTerm, setSearchTerm] = useState('');
  const [isAdvancedVisible, setIsAdvancedVisible] = useState(false);

  const { regularObjectMetadataItems, advancedObjectMetadataItems } =
    useObjectMetadataItemsThatCanHavePermission();

  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const { advancedObjectsChangedFromDefault, resetAdvancedObjectToDefault } =
    useAdvancedObjectDefaultPermissions({
      roleId,
      advancedObjectMetadataItems,
    });

  const normalizedSearchTerm = normalizeSearchText(searchTerm);

  const isObjectMatchingSearchTerm = (
    objectMetadataItem: EnrichedObjectMetadataItem,
  ) =>
    normalizeSearchText(objectMetadataItem.labelPlural).includes(
      normalizedSearchTerm,
    );

  const overriddenObjectMetadataItems = regularObjectMetadataItems.filter(
    (objectMetadataItem) =>
      hasObjectPermissionOverride({
        role: settingsDraftRole,
        objectUniversalIdentifier: objectMetadataItem.universalIdentifier,
      }),
  );

  const visibleOverriddenObjectMetadataItems =
    overriddenObjectMetadataItems.filter(isObjectMatchingSearchTerm);

  const visibleAdvancedObjectMetadataItems = isAdvancedVisible
    ? advancedObjectMetadataItems.filter(isObjectMatchingSearchTerm)
    : [];

  const hasNoVisibleObjects =
    visibleOverriddenObjectMetadataItems.length === 0 &&
    visibleAdvancedObjectMetadataItems.length === 0;

  const hasHiddenAdvancedObjectOverride =
    !isAdvancedVisible &&
    advancedObjectMetadataItems.some((objectMetadataItem) =>
      hasObjectPermissionOverride({
        role: settingsDraftRole,
        objectUniversalIdentifier: objectMetadataItem.universalIdentifier,
      }),
    );

  const getEmptyStateMessage = () => {
    if (isNonEmptyString(searchTerm)) {
      return t`No objects found`;
    }

    if (hasHiddenAdvancedObjectOverride) {
      return t`Every regular object follows the all objects access. Advanced objects have their own access, shown with the filter.`;
    }

    return t`Every object follows the all objects access.`;
  };

  const addableObjectMetadataItems = regularObjectMetadataItems.filter(
    (objectMetadataItem) =>
      !overriddenObjectMetadataItems.includes(objectMetadataItem),
  );

  return (
    <Section.Root>
      <Section.Header
        title={t`Objects`}
        description={description ?? t`Objects and fields permissions settings`}
      />
      <SettingsRolePermissionsAllObjectsCard
        roleId={roleId}
        isEditable={isEditable}
        requiredOperations={getRequiredObjectOperations({
          applicationGrantConstraints,
        })}
        requestingApplicationName={applicationGrantConstraints?.applicationName}
      />
      <StyledOverridesTable>
        <StyledSearchContainer>
          <SearchInput
            placeholder={t`Search an object...`}
            value={searchTerm}
            onValueChange={setSearchTerm}
            actions={
              <SettingsRolePermissionsObjectsFilterDropdown
                isAdvancedVisible={isAdvancedVisible}
                onAdvancedVisibleChange={setIsAdvancedVisible}
              />
            }
          />
        </StyledSearchContainer>
        <Table>
          <TableRow
            gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}
          >
            <TableHeader>{t`Overrides`}</TableHeader>
            <TableHeader>{t`Access`}</TableHeader>
            <TableHeader />
          </TableRow>
          <TableBody>
            {visibleOverriddenObjectMetadataItems.map((objectMetadataItem) => (
              <SettingsRolePermissionsObjectOverrideRow
                key={objectMetadataItem.id}
                roleId={roleId}
                objectMetadataItem={objectMetadataItem}
                isEditable={isEditable}
                requiredOperations={getRequiredObjectOperations({
                  applicationGrantConstraints,
                  objectUniversalIdentifier:
                    objectMetadataItem.universalIdentifier,
                })}
                requestingApplicationName={
                  applicationGrantConstraints?.applicationName
                }
                isRequestedByApplication={isObjectRequestedByApplication({
                  applicationGrantConstraints,
                  objectUniversalIdentifier:
                    objectMetadataItem.universalIdentifier,
                })}
                isRecordAccessOnly={isDefined(applicationGrantConstraints)}
              />
            ))}
            {visibleAdvancedObjectMetadataItems.map((objectMetadataItem) => (
              <SettingsRolePermissionsObjectOverrideRow
                key={objectMetadataItem.id}
                roleId={roleId}
                objectMetadataItem={objectMetadataItem}
                isEditable={isEditable}
                isChangedFromDefault={advancedObjectsChangedFromDefault.includes(
                  objectMetadataItem,
                )}
                onResetToDefault={() =>
                  resetAdvancedObjectToDefault(objectMetadataItem)
                }
                requiredOperations={getRequiredObjectOperations({
                  applicationGrantConstraints,
                  objectUniversalIdentifier:
                    objectMetadataItem.universalIdentifier,
                })}
                requestingApplicationName={
                  applicationGrantConstraints?.applicationName
                }
                isRequestedByApplication={isObjectRequestedByApplication({
                  applicationGrantConstraints,
                  objectUniversalIdentifier:
                    objectMetadataItem.universalIdentifier,
                })}
                isRecordAccessOnly={isDefined(applicationGrantConstraints)}
              />
            ))}
            {hasNoVisibleObjects && (
              <TableCell color={themeCssVariables.font.color.tertiary}>
                {getEmptyStateMessage()}
              </TableCell>
            )}
          </TableBody>
        </Table>
        {isEditable && (
          <TableFooter>
            <SettingsRolePermissionsAddObjectDropdown
              roleId={roleId}
              objectMetadataItems={addableObjectMetadataItems}
            />
          </TableFooter>
        )}
      </StyledOverridesTable>
    </Section.Root>
  );
};
