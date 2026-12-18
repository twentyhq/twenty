import { type ReactNode } from 'react';
import { PhoneDisplay } from '@/ui/field/display/components/PhoneDisplay';
import { MultiItemFieldMenuItem } from './MultiItemFieldMenuItem';

type PhonesFieldMenuItemProps = {
  dropdownId: string;
  onEdit?: () => void;
  onSetAsPrimary?: () => void;
  onDelete?: () => void;
  phone: { number: string; callingCode: string };
  showPrimaryIcon: boolean;
  showSetAsPrimaryButton: boolean;
  LeftComponent?: ReactNode;
};

export const PhonesFieldMenuItem = ({
  dropdownId,
  onEdit,
  onSetAsPrimary,
  onDelete,
  phone,
  showPrimaryIcon,
  showSetAsPrimaryButton,
  LeftComponent,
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
      LeftComponent={LeftComponent}
    />
  );
};
