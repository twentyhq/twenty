import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { dashboardDraftDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftDateFiltersComponentSelector';
import { useUpdateSidePanelPageInfo } from '@/side-panel/hooks/useUpdateSidePanelPageInfo';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type ChangeEvent, useId, useState } from 'react';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledNameField = styled.label`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

type DashboardDateFilterNameInputProps = {
  filterId: string;
};

export const DashboardDateFilterNameInput = ({
  filterId,
}: DashboardDateFilterNameInputProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const dateFilters = useAtomComponentSelectorValue(
    dashboardDraftDateFiltersComponentSelector,
    pageLayoutId,
  );
  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter(pageLayoutId);
  const { updateSidePanelPageInfo } = useUpdateSidePanelPageInfo();
  const descriptionId = useId();

  const savedName = dateFilters.find(({ id }) => id === filterId)?.label ?? '';
  const [name, setName] = useState(savedName);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextName = event.target.value;
    const trimmedNextName = nextName.trim();

    setName(nextName);

    if (!isNonEmptyString(trimmedNextName)) {
      return;
    }

    updateDraftDashboardDateFilter({
      filterId,
      edit: { label: trimmedNextName },
    });
    updateSidePanelPageInfo({
      pageTitle: trimmedNextName,
      pageIcon: IconCalendarEvent,
    });
  };

  return (
    <StyledNameField>
      {t`Name`}
      <Input
        aria-label={t`Name`}
        aria-describedby={descriptionId}
        value={name}
        onChange={handleChange}
        onBlur={() => setName(savedName)}
      />
      <StyledDescription id={descriptionId}>
        {t`Shown on its chip in the filter bar.`}
      </StyledDescription>
    </StyledNameField>
  );
};
