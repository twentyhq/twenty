import { DropdownMenuHeader } from '@/ui/layout/dropdown/components/DropdownMenuHeader/DropdownMenuHeader';
import { DropdownMenuHeaderLeftComponent } from '@/ui/layout/dropdown/components/DropdownMenuHeader/internal/DropdownMenuHeaderLeftComponent';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { IconX } from 'twenty-ui/icon';

type ObjectFilterDropdownCloseHeaderProps = {
  label?: string;
};

export const ObjectFilterDropdownCloseHeader = ({
  label,
}: ObjectFilterDropdownCloseHeaderProps) => {
  const { closeDropdown } = useCloseDropdown();

  return (
    <DropdownMenuHeader
      StartComponent={
        <DropdownMenuHeaderLeftComponent
          onClick={() => closeDropdown()}
          Icon={IconX}
        />
      }
    >
      {label}
    </DropdownMenuHeader>
  );
};
