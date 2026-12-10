import { ChartDashboardDateFilterCreateFormFocusEffect } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterCreateFormFocusEffect';
import { useConnectChartDashboardDateFilter } from '@/side-panel/pages/page-layout/hooks/useConnectChartDashboardDateFilter';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { chartDashboardDateFilterNewNameComponentFamilyState } from '@/side-panel/pages/page-layout/states/chartDashboardDateFilterNewNameComponentFamilyState';
import { useAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type FormEvent, useRef } from 'react';
import { Button, Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { v4 } from 'uuid';

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

type ChartDashboardDateFilterCreateFormProps = {
  dropdownId: string;
  fieldMetadataId: string;
  selectedFilterId?: string;
  recordFilterId?: string;
};

export const ChartDashboardDateFilterCreateForm = ({
  dropdownId,
  fieldMetadataId,
  selectedFilterId,
  recordFilterId,
}: ChartDashboardDateFilterCreateFormProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const [chartDashboardDateFilterNewName, setChartDashboardDateFilterNewName] =
    useAtomComponentFamilyState(
      chartDashboardDateFilterNewNameComponentFamilyState,
      dropdownId,
      pageLayoutId,
    );
  const { connectChartDashboardDateFilter } =
    useConnectChartDashboardDateFilter();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const label = chartDashboardDateFilterNewName.trim();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isNonEmptyString(label)) {
      return;
    }

    connectChartDashboardDateFilter({
      dropdownId,
      filterId: v4(),
      label,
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
        value={chartDashboardDateFilterNewName}
        onChange={(event) =>
          setChartDashboardDateFilterNewName(event.target.value)
        }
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
      <ChartDashboardDateFilterCreateFormFocusEffect
        nameInputRef={nameInputRef}
      />
    </StyledForm>
  );
};
