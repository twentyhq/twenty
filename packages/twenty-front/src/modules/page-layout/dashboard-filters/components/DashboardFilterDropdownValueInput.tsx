import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { styled } from '@linaria/react';
import { type KeyboardEvent } from 'react';
import { Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

const StyledValueRow = styled.div`
  align-items: center;
  box-sizing: border-box;
  display: flex;
  height: ${themeCssVariables.spacing[8]};
  padding: 0 ${themeCssVariables.spacing[2]};
`;

type DashboardFilterDropdownValueInputProps = {
  type: 'text' | 'number';
  filter: Pick<PageLayoutFilter, 'id' | 'label'>;
  filterValue: PageLayoutFilterDefaultValue;
};

export const DashboardFilterDropdownValueInput = ({
  type,
  filter,
  filterValue,
}: DashboardFilterDropdownValueInputProps) => {
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const { closeDropdown } = useCloseDropdown();

  const handleValueChange = (value: string) => {
    setDashboardFilterValue({
      filterId: filter.id,
      value: { operand: filterValue.operand, value },
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      closeDropdown(`dashboard-filter-${filter.id}`);
    }
  };

  return (
    <StyledValueRow>
      <Input
        type={type}
        variant="plain"
        hasFocusRing={false}
        aria-label={filter.label}
        placeholder={filter.label}
        value={filterValue.value}
        onValueChange={handleValueChange}
        onKeyDown={handleKeyDown}
        autoFocus
      />
    </StyledValueRow>
  );
};
