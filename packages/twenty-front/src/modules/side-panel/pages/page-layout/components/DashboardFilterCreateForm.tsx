import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { DashboardFilterCreateFormFocusEffect } from '@/side-panel/pages/page-layout/components/DashboardFilterCreateFormFocusEffect';
import { useConnectDashboardFilter } from '@/side-panel/pages/page-layout/hooks/useConnectDashboardFilter';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { dashboardFilterNewNameComponentFamilyState } from '@/side-panel/pages/page-layout/states/dashboardFilterNewNameComponentFamilyState';
import { useAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type FormEvent, useRef } from 'react';
import { Button, Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { v7 } from 'uuid';

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

type DashboardFilterCreateFormProps = {
  dropdownId: string;
  bindingField: DashboardFilterBindingField;
  filterKind: DashboardFilterKind;
  selectedFilterId?: string;
  recordFilterId?: string;
};

export const DashboardFilterCreateForm = ({
  dropdownId,
  bindingField,
  filterKind,
  selectedFilterId,
  recordFilterId,
}: DashboardFilterCreateFormProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const [dashboardFilterNewName, setDashboardFilterNewName] =
    useAtomComponentFamilyState(
      dashboardFilterNewNameComponentFamilyState,
      dropdownId,
      pageLayoutId,
    );
  const { connectDashboardFilter } = useConnectDashboardFilter();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const label = dashboardFilterNewName.trim();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isNonEmptyString(label)) {
      return;
    }

    connectDashboardFilter({
      dropdownId,
      filterId: v7(),
      label,
      filterKind,
      bindingField,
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
        value={dashboardFilterNewName}
        onChange={(event) => setDashboardFilterNewName(event.target.value)}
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
      <DashboardFilterCreateFormFocusEffect nameInputRef={nameInputRef} />
    </StyledForm>
  );
};
