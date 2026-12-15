import { PhoneDisplay } from '@/ui/field/display/components/PhoneDisplay';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { MultiItemFieldMenuItem } from './MultiItemFieldMenuItem';

type PhonesFieldMenuItemProps = {
  dropdownId: string;
  onEdit?: () => void;
  onSetAsPrimary?: () => void;
  onDelete?: () => void;
  phone: { number: string; callingCode: string };
  showPrimaryIcon: boolean;
  showSetAsPrimaryButton: boolean;
  category?: FieldMetadataItemOption;
};

export const PhonesFieldMenuItem = ({
  dropdownId,
  onEdit,
  onSetAsPrimary,
  onDelete,
  phone,
  showPrimaryIcon,
  showSetAsPrimaryButton,
  category,
}: PhonesFieldMenuItemProps) => {
  return (
    <MultiItemFieldMenuItem
      dropdownId={dropdownId}
      value={{ number: phone.number, callingCode: phone.callingCode }}
      onEdit={onEdit}
      onSetAsPrimary={onSetAsPrimary}
      onDelete={onDelete}
      DisplayComponent={PhoneDisplay}
      showPrimaryIcon={showPrimaryIcon}
      showSetAsPrimaryButton={showSetAsPrimaryButton}
      category={category}
    />
  );
};
