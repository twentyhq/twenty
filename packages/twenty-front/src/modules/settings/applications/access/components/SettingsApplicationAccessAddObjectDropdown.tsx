import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsRolePermissionsAddObjectDropdownItem } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsAddObjectDropdownItem';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from '@sniptt/guards';
import { useState } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconPlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

type SettingsApplicationAccessAddObjectDropdownProps = {
  applicationId: string;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  onAdd: (objectMetadataItem: EnrichedObjectMetadataItem) => void;
};

export const SettingsApplicationAccessAddObjectDropdown = ({
  applicationId,
  objectMetadataItems,
  onAdd,
}: SettingsApplicationAccessAddObjectDropdownProps) => {
  const { t } = useLingui();
  const [searchInputValue, setSearchInputValue] = useState('');

  const listedObjectMetadataItems = objectMetadataItems.filter(
    (objectMetadataItem) =>
      objectMetadataItem.labelPlural
        .toLowerCase()
        .includes(searchInputValue.toLowerCase()),
  );

  return (
    <DropdownRoot
      dropdownId={`settings-application-access-add-object-${applicationId}`}
      type="menu"
      onOpenChange={(open) => {
        if (!open) {
          setSearchInputValue('');
        }
      }}
    >
      <Dropdown.Trigger
        render={
          <Button
            size="sm"
            variant="outline"
            startIcon={<IconPlus />}
            disabled={!isNonEmptyArray(objectMetadataItems)}
          />
        }
      >
        {t`Add object`}
      </Dropdown.Trigger>
      <DropdownContent
        width={GenericDropdownContentWidth.Large}
        align="end"
        aria-label={t`Add object`}
      >
        <Dropdown.Search
          value={searchInputValue}
          onValueChange={setSearchInputValue}
          placeholder={t`Search objects`}
          aria-label={t`Search objects`}
        />
        <Dropdown.Separator />
        <Dropdown.Section scrollable>
          {listedObjectMetadataItems.map((objectMetadataItem) => (
            <SettingsRolePermissionsAddObjectDropdownItem
              key={objectMetadataItem.id}
              objectMetadataItem={objectMetadataItem}
              onClick={() => onAdd(objectMetadataItem)}
            />
          ))}
          {!isNonEmptyArray(listedObjectMetadataItems) && (
            <Dropdown.Empty>{t`No objects found`}</Dropdown.Empty>
          )}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
