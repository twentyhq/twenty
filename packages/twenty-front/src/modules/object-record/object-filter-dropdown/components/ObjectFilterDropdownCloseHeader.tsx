import { DropdownMenuHeader } from '@/ui/layout/dropdown/components/DropdownMenuHeader/DropdownMenuHeader';
import { DropdownMenuHeaderLeftComponent } from '@/ui/layout/dropdown/components/DropdownMenuHeader/internal/DropdownMenuHeaderLeftComponent';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { type ReactNode } from 'react';
import { IconX } from 'twenty-ui/icon';

type ObjectFilterDropdownCloseHeaderProps = {
  label?: string;
  action?: ReactNode;
};

export const ObjectFilterDropdownCloseHeader = ({
  label,
  action,
}: ObjectFilterDropdownCloseHeaderProps) => {
  const { closeDropdown } = useCloseDropdown();

  return (
    <DropdownMenuHeader
      EndComponent={action}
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
