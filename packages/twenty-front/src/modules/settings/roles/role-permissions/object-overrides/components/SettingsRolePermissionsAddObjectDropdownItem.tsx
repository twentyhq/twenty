import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { Dropdown } from 'twenty-ui/components/navigation';

type SettingsRolePermissionsAddObjectDropdownItemProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  onClick: () => void;
};

export const SettingsRolePermissionsAddObjectDropdownItem = ({
  objectMetadataItem,
  onClick,
}: SettingsRolePermissionsAddObjectDropdownItemProps) => (
  <Dropdown.ActionItem
    startIcon={<ObjectMetadataIcon objectMetadataItem={objectMetadataItem} />}
    onClick={onClick}
  >
    {objectMetadataItem.labelPlural}
  </Dropdown.ActionItem>
);
