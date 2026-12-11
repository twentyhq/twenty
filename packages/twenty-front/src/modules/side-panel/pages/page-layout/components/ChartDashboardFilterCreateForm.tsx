import { ChartDashboardFilterCreateFormFocusEffect } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterCreateFormFocusEffect';
import { useConnectChartDashboardFilter } from '@/side-panel/pages/page-layout/hooks/useConnectChartDashboardFilter';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { chartDashboardFilterNewNameComponentFamilyState } from '@/side-panel/pages/page-layout/states/chartDashboardFilterNewNameComponentFamilyState';
import { useAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type FormEvent, useRef } from 'react';
import { Button, Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { v4 } from 'uuid';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

type ChartDashboardFilterCreateFormProps = {
  dropdownId: string;
  fieldMetadataId: string;
  filterKind: DashboardFilterKind;
  selectedFilterId?: string;
  recordFilterId?: string;
};

export const ChartDashboardFilterCreateForm = ({
  dropdownId,
  fieldMetadataId,
  filterKind,
  selectedFilterId,
  recordFilterId,
}: ChartDashboardFilterCreateFormProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const [chartDashboardFilterNewName, setChartDashboardFilterNewName] =
    useAtomComponentFamilyState(
      chartDashboardFilterNewNameComponentFamilyState,
      dropdownId,
      pageLayoutId,
    );
  const { connectChartDashboardFilter } = useConnectChartDashboardFilter();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const label = chartDashboardFilterNewName.trim();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isNonEmptyString(label)) {
      return;
    }

    connectChartDashboardFilter({
      dropdownId,
      filterId: v4(),
      label,
      filterKind,
      fieldMetadataId,
      selectedFilterId,
      recordFilterId,
    });
  };

  return (
    <StyledForm onSubmit={handleSubmit}>
      <Input
        ref={nameInputRef}
        size="sm"
        aria-label={t`Filter name`}
        value={chartDashboardFilterNewName}
        onChange={(event) => setChartDashboardFilterNewName(event.target.value)}
      />
      <Button
        type="submit"
        size="sm"
        color="accent"
        variant="solid"
        disabled={!isNonEmptyString(label)}
      >
        {t`Create`}
      </Button>
      <ChartDashboardFilterCreateFormFocusEffect nameInputRef={nameInputRef} />
    </StyledForm>
  );
};
