import { GRAPH_TYPE_INFORMATION } from '@/side-panel/pages/page-layout/constants/GraphTypeInformation';
import { getCurrentGraphTypeFromConfig } from '@/side-panel/pages/page-layout/utils/getCurrentGraphTypeFromConfig';
import { isWidgetConfigurationOfTypeGraph } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfTypeGraph';
import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { SidePanelOptionsDropdown } from '@/side-panel/components/SidePanelOptionsDropdown';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { SidePanelPages } from 'twenty-shared/types';
import { useUpdateSidePanelPageInfo } from '@/side-panel/hooks/useUpdateSidePanelPageInfo';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { useId, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCalendarEvent, IconTrash } from 'twenty-ui/icon';
import { Input } from 'twenty-ui/primitives/input';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledNameField = styled.label`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const StyledWidgets = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

type DashboardDateFilterNameProps = {
  initialName: string;
  onRename: (name: string) => void;
};

const DashboardDateFilterName = ({
  initialName,
  onRename,
}: DashboardDateFilterNameProps) => {
  const { t } = useLingui();
  const [name, setName] = useState(initialName);
  const descriptionId = useId();

  return (
    <StyledNameField>
      {t`Name`}
      <Input
        aria-label={t`Name`}
        aria-describedby={descriptionId}
        value={name}
        onChange={(event) => {
          const nextName = event.target.value;
          setName(nextName);
          if (nextName.trim().length > 0) {
            onRename(nextName.trim());
          }
        }}
        onBlur={() => setName(name.trim() || initialName)}
      />
      <StyledDescription
        id={descriptionId}
      >{t`Shown on its chip in the filter bar.`}</StyledDescription>
    </StyledNameField>
  );
};

export const SidePanelDashboardDateFilterSettings = () => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const dashboardDateFilterEditingId = useAtomComponentStateValue(
    dashboardDateFilterEditingIdComponentState,
    pageLayoutId,
  );
  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter(pageLayoutId);
  const { navigatePageLayoutSidePanel } = useNavigatePageLayoutSidePanel();
  const setPageLayoutEditingWidgetId = useSetAtomComponentState(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const { updateSidePanelPageInfo } = useUpdateSidePanelPageInfo();
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const optionsDropdownId = useId();

  const filter = getDraftPageLayoutFilters(pageLayoutDraft).find(
    ({ input }) => input.id === dashboardDateFilterEditingId,
  );

  if (!isDefined(filter)) {
    return null;
  }

  const widgetIds = new Set(
    filter.bindings.map(({ pageLayoutWidgetId }) => pageLayoutWidgetId),
  );
  const widgets = pageLayoutDraft.tabs
    .filter(({ isActive }) => isActive)
    .flatMap(({ widgets }) => widgets)
    .flatMap(({ id, title, isActive, configuration }) =>
      isActive &&
      widgetIds.has(id) &&
      isWidgetConfigurationOfTypeGraph(configuration)
        ? [
            {
              id,
              title,
              Icon: GRAPH_TYPE_INFORMATION[
                getCurrentGraphTypeFromConfig(configuration)
              ].icon,
            },
          ]
        : [],
    );

  return (
    <StyledContainer>
      <StyledContent>
        <DashboardDateFilterName
          key={filter.input.id}
          initialName={filter.input.label}
          onRename={(name) => {
            updateDraftDashboardDateFilter(filter.input.id, { label: name });
            updateSidePanelPageInfo({
              pageTitle: name,
              pageIcon: IconCalendarEvent,
            });
          }}
        />
        <StyledWidgets role="group" aria-label={t`Used by`}>
          <span>{t`Used by`}</span>
          {isNonEmptyArray(widgets) ? (
            widgets.map(({ id, title, Icon }) => (
              <ListItem
                key={id}
                render={<button type="button" />}
                startIcon={<Icon />}
                onClick={() => {
                  closeAnyOpenDropdown();
                  setPageLayoutEditingWidgetId(id);
                  navigatePageLayoutSidePanel({
                    sidePanelPage: SidePanelPages.DashboardChartSettings,
                    pageTitle: title,
                    resetNavigationStack: true,
                  });
                }}
              >
                {title}
              </ListItem>
            ))
          ) : (
            <StyledDescription>{t`No connected widgets`}</StyledDescription>
          )}
        </StyledWidgets>
      </StyledContent>
      <SidePanelFooter
        actions={[
          <SidePanelOptionsDropdown
            key="options"
            dropdownId={optionsDropdownId}
          >
            <Dropdown.ActionItem
              onClick={() => {
                closeSidePanelMenu();
                updateDraftDashboardDateFilter(filter.input.id, {
                  isDeleted: true,
                });
              }}
              startIcon={<IconTrash />}
              color="danger"
            >
              {t`Delete dashboard filter`}
            </Dropdown.ActionItem>
          </SidePanelOptionsDropdown>,
        ]}
      />
    </StyledContainer>
  );
};
