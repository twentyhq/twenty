import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Input } from 'twenty-ui/primitives/input';
import {
  type PageLayoutFilter,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardTextFilterDropdownContentProps = {
  textFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
};

export const DashboardTextFilterDropdownContent = ({
  textFilter,
}: DashboardTextFilterDropdownContentProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const { closeDropdown } = useCloseDropdown();

  const handleValueChange = (value: string) => {
    setDashboardFilterValue({
      filterId: textFilter.id,
      value: { operand: ViewFilterOperand.CONTAINS, value },
    });
  };

  return (
    <>
      <Dropdown.Header>
        <Dropdown.Title>{textFilter.label}</Dropdown.Title>
        <Dropdown.Close aria-label={t`Close`} />
      </Dropdown.Header>
      <Dropdown.Section>
        <Input
          size="sm"
          aria-label={textFilter.label}
          placeholder={t`Contains`}
          value={textFilter.defaultValue?.value ?? ''}
          onValueChange={handleValueChange}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              closeDropdown(`dashboard-filter-${textFilter.id}`);
            }
          }}
          autoFocus
        />
      </Dropdown.Section>
    </>
  );
};
