import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { SettingsSearchFilterTrigger } from '@/settings/components/SettingsSearchFilterTrigger';
import { useAdvancedObjectDefaultPermissions } from '@/settings/roles/role-permissions/object-overrides/hooks/useAdvancedObjectDefaultPermissions';
import { SettingsRolePermissionsAddObjectDropdown } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsAddObjectDropdown';
import { SettingsRolePermissionsAllObjectsCard } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsAllObjectsCard';
import { SettingsRolePermissionsObjectOverrideRow } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOverrideRow';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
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
import { Section } from 'twenty-ui/components/layout';
import { SearchInput } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { SettingsRow } from 'twenty-ui/components/settings';
import { IconSettings } from 'twenty-ui/icon';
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
};

export const SettingsRolePermissionsObjectsSection = ({
  roleId,
  isEditable,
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

  const { advancedObjectIdsChangedFromDefault, resetAdvancedObjectToDefault } =
    useAdvancedObjectDefaultPermissions({
      roleId,
      advancedObjectMetadataItems,
    });

  const normalizedSearchTerm = normalizeSearchText(searchTerm);

  const matchesSearch = (objectMetadataItem: EnrichedObjectMetadataItem) =>
    normalizeSearchText(objectMetadataItem.labelPlural).includes(
      normalizedSearchTerm,
    );

  const overriddenObjectMetadataItems = regularObjectMetadataItems.filter(
    (objectMetadataItem) =>
      hasObjectPermissionOverride({
        role: settingsDraftRole,
        objectMetadataId: objectMetadataItem.id,
      }),
  );

  const visibleOverriddenObjectMetadataItems =
    overriddenObjectMetadataItems.filter(matchesSearch);

  const visibleAdvancedObjectMetadataItems = isAdvancedVisible
    ? advancedObjectMetadataItems.filter(matchesSearch)
    : [];

  const hasNoVisibleObjects =
    visibleOverriddenObjectMetadataItems.length === 0 &&
    visibleAdvancedObjectMetadataItems.length === 0;

  const addableObjectMetadataItems = regularObjectMetadataItems.filter(
    (objectMetadataItem) =>
      !overriddenObjectMetadataItems.includes(objectMetadataItem),
  );

  return (
    <Section.Root>
      <Section.Header
        title={t`Objects`}
        description={t`Objects and fields permissions settings`}
      />
      <SettingsRolePermissionsAllObjectsCard
        roleId={roleId}
        isEditable={isEditable}
      />
      <StyledOverridesTable>
        <StyledSearchContainer>
          <SearchInput
            placeholder={t`Search an object...`}
            value={searchTerm}
            onValueChange={setSearchTerm}
            actions={
              <DropdownRoot
                dropdownId="settings-role-objects-filter-dropdown"
                type="panel"
              >
                <SettingsSearchFilterTrigger />
                <DropdownContent
                  side="bottom"
                  align="end"
                  sideOffset={8}
                  alignOffset={0}
                >
                  <Dropdown.Section>
                    <SettingsRow
                      startElement={<IconSettings />}
                      onCheckedChange={() =>
                        setIsAdvancedVisible(!isAdvancedVisible)
                      }
                      checked={isAdvancedVisible}
                    >{t`Advanced objects`}</SettingsRow>
                  </Dropdown.Section>
                </DropdownContent>
              </DropdownRoot>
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
              />
            ))}
            {visibleAdvancedObjectMetadataItems.map((objectMetadataItem) => (
              <SettingsRolePermissionsObjectOverrideRow
                key={objectMetadataItem.id}
                roleId={roleId}
                objectMetadataItem={objectMetadataItem}
                isEditable={isEditable}
                isChangedFromDefault={advancedObjectIdsChangedFromDefault.includes(
                  objectMetadataItem.id,
                )}
                onResetToDefault={() =>
                  resetAdvancedObjectToDefault(objectMetadataItem)
                }
              />
            ))}
            {hasNoVisibleObjects && (
              <TableCell color={themeCssVariables.font.color.tertiary}>
                {isNonEmptyString(searchTerm)
                  ? t`No objects found`
                  : t`Every object follows the all objects access.`}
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
