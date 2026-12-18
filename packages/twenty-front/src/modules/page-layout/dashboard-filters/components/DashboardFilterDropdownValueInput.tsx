import { styled } from '@linaria/react';
import { type KeyboardEvent } from 'react';
import { Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledValueRow = styled.div`
  align-items: center;
  box-sizing: border-box;
  display: flex;
  height: 32px;
  padding: 0 ${themeCssVariables.spacing[2]};
`;

type DashboardFilterDropdownValueInputProps = {
  type: 'text' | 'number';
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  onEnter: () => void;
};

export const DashboardFilterDropdownValueInput = ({
  type,
  label,
  value,
  onValueChange,
  onEnter,
}: DashboardFilterDropdownValueInputProps) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      onEnter();
    }
  };

  return (
    <StyledValueRow>
      <Input
        type={type}
        variant="plain"
        hasFocusRing={false}
        aria-label={label}
        placeholder={label}
        value={value}
        onValueChange={onValueChange}
        onKeyDown={handleKeyDown}
        autoFocus
      />
    </StyledValueRow>
  );
};
