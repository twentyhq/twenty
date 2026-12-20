import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';

type DashboardFilterDropdownHeaderProps = {
  label: string;
};

export const DashboardFilterDropdownHeader = ({
  label,
}: DashboardFilterDropdownHeaderProps) => {
  const { t } = useLingui();

  return (
    <Dropdown.Header>
      <Dropdown.Close aria-label={t`Close`} />
      <Dropdown.Title>{label}</Dropdown.Title>
    </Dropdown.Header>
  );
};
