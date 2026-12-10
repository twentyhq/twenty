import { useDeleteDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useDeleteDraftDashboardDateFilter';
import { SidePanelOptionsDropdown } from '@/side-panel/components/SidePanelOptionsDropdown';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconTrash } from 'twenty-ui/icon';

type DashboardDateFilterSettingsFooterProps = {
  pageLayoutId: string;
  dateFilterId: string;
};

export const DashboardDateFilterSettingsFooter = ({
  pageLayoutId,
  dateFilterId,
}: DashboardDateFilterSettingsFooterProps) => {
  const dropdownId = useId();
  const { t } = useLingui();
  const { deleteDraftDashboardDateFilter } =
    useDeleteDraftDashboardDateFilter(pageLayoutId);

  const handleDeleteDashboardDateFilter = () => {
    deleteDraftDashboardDateFilter(dateFilterId);
  };

  return (
    <SidePanelFooter
      actions={[
        <SidePanelOptionsDropdown key="options" dropdownId={dropdownId}>
          <Dropdown.ActionItem
            onClick={handleDeleteDashboardDateFilter}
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
