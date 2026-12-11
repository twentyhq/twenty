import { useDeleteDraftDashboardFilter } from '@/page-layout/dashboard-filters/hooks/useDeleteDraftDashboardFilter';
import { SidePanelOptionsDropdown } from '@/side-panel/components/SidePanelOptionsDropdown';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconTrash } from 'twenty-ui/icon';

type DashboardFilterSettingsFooterProps = {
  pageLayoutId: string;
  dateFilterId: string;
};

export const DashboardFilterSettingsFooter = ({
  pageLayoutId,
  dateFilterId,
}: DashboardFilterSettingsFooterProps) => {
  const dropdownId = useId();
  const { t } = useLingui();
  const { deleteDraftDashboardFilter } =
    useDeleteDraftDashboardFilter(pageLayoutId);

  const handleDeleteDashboardFilter = () => {
    deleteDraftDashboardFilter(dateFilterId);
  };

  return (
    <SidePanelFooter
      actions={[
        <SidePanelOptionsDropdown key="options" dropdownId={dropdownId}>
          <Dropdown.ActionItem
            onClick={handleDeleteDashboardFilter}
            startIcon={<IconTrash />}
            color="danger"
          >
            {t`Delete dashboard filter`}
          </Dropdown.ActionItem>
        </SidePanelOptionsDropdown>,
      ]}
    />
  );
};
