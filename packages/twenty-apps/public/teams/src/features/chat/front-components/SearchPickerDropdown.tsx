import styled from '@emotion/styled';
import { type ReactNode, useState } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconChevronDown } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

const StyledTrigger = styled(Button)`
  justify-content: flex-start;
`;

type SearchPickerDropdownProps = {
  label: string;
  startIcon?: ReactNode;
  ariaLabel: string;
  disabled?: boolean;
  children: (closeDropdown: () => void) => ReactNode;
};

export const SearchPickerDropdown = ({
  label,
  startIcon,
  ariaLabel,
  disabled,
  children,
}: SearchPickerDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dropdown.Root type="picker" open={isOpen} onOpenChange={setIsOpen}>
      <Dropdown.Trigger
        disabled={disabled}
        render={
          <StyledTrigger
            type="button"
            variant="outline"
            size="sm"
            fullWidth
            aria-label={ariaLabel}
            startIcon={startIcon}
            endIcon={<IconChevronDown />}
          >
            {label}
          </StyledTrigger>
        }
      />
      <Dropdown.Content aria-label={ariaLabel} width={280}>
        {isOpen && children(() => setIsOpen(false))}
      </Dropdown.Content>
    </Dropdown.Root>
  );
};
