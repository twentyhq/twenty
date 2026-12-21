import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  type PageLayoutFilter,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardBooleanFilterDropdownContentProps = {
  booleanFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
};

export const DashboardBooleanFilterDropdownContent = ({
  booleanFilter,
}: DashboardBooleanFilterDropdownContentProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();

  const handleValueChange = (value: string | null) => {
    setDashboardFilterValue({
      filterId: booleanFilter.id,
      value: { operand: ViewFilterOperand.IS, value: value ?? '' },
    });
  };

  return (
    <>
      <DashboardFilterDropdownHeader label={booleanFilter.label} />
      <Dropdown.Section>
        <Dropdown.SelectionGroup
          aria-label={booleanFilter.label}
          value={booleanFilter.defaultValue?.value ?? ''}
          onValueChange={handleValueChange}
        >
          <Dropdown.OptionItem value="">{t`Any`}</Dropdown.OptionItem>
          <Dropdown.OptionItem value="true">{t`True`}</Dropdown.OptionItem>
          <Dropdown.OptionItem value="false">{t`False`}</Dropdown.OptionItem>
        </Dropdown.SelectionGroup>
      </Dropdown.Section>
    </>
  );
};
