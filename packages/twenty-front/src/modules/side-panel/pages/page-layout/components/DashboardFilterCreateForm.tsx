import { DASHBOARD_FILTER_TYPE_ICONS } from '@/page-layout/dashboard-filters/constants/DashboardFilterTypeIcons';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { DashboardFilterDefaultValueInput } from '@/side-panel/pages/page-layout/components/DashboardFilterDefaultValueInput';
import { DashboardFilterCreateFormFocusEffect } from '@/side-panel/pages/page-layout/components/DashboardFilterCreateFormFocusEffect';
import { useConnectDashboardFilter } from '@/side-panel/pages/page-layout/hooks/useConnectDashboardFilter';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { dashboardFilterNewNameComponentFamilyState } from '@/side-panel/pages/page-layout/states/dashboardFilterNewNameComponentFamilyState';
import { buildNewDashboardFilter } from '@/side-panel/pages/page-layout/utils/buildNewDashboardFilter';
import { useAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { type FormEvent, useRef, useState } from 'react';
import { IconButton } from 'twenty-ui/components/input';
import { Button, Field, Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { v7 } from 'uuid';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledIconAndName = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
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
  const [iconKey, setIconKey] = useState<string>();
  const [filterId] = useState(() => v7());
  const [defaultValue, setDefaultValue] =
    useState<PageLayoutFilterDefaultValue>();
  const FilterTypeIcon = DASHBOARD_FILTER_TYPE_ICONS[filterKind.type];

  const label = dashboardFilterNewName.trim();
  const previewedFilter = buildNewDashboardFilter({
    filterId,
    widgetId: '',
    bindingField,
    newFilter: { label, defaultValue, ...filterKind },
    position: 0,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isNonEmptyString(label)) {
      return;
    }

    connectDashboardFilter({
      dropdownId,
      filterId,
      label,
      icon: iconKey,
      defaultValue,
      filterKind,
      bindingField,
      selectedFilterId,
      recordFilterId,
    });
  };

  return (
    <StyledForm onSubmit={handleSubmit}>
      <StyledIconAndName>
        <IconPicker
          dropdownId={`${dropdownId}-icon`}
          selectedIconKey={iconKey}
          onChange={({ iconKey: newIconKey }) => setIconKey(newIconKey)}
          clickableComponent={
            !isDefined(iconKey) ? (
              <IconButton aria-label={t`Choose an icon`} variant="outline">
                <FilterTypeIcon />
              </IconButton>
            ) : undefined
          }
        />
        <Input
          ref={nameInputRef}
          aria-label={t`Filter name`}
          value={dashboardFilterNewName}
          onChange={(event) => setDashboardFilterNewName(event.target.value)}
        />
      </StyledIconAndName>
      <Field.Root>
        <Field.Label>{t`Default value`}</Field.Label>
        <DashboardFilterDefaultValueInput
          filter={previewedFilter}
          onChange={setDefaultValue}
        />
      </Field.Root>
      <Button
        type="submit"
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
