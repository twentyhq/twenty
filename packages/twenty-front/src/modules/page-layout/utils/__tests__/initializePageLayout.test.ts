import { createStore } from 'jotai';

import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { isDashboardInEditModeFamilySelector } from '@/page-layout/states/selectors/isDashboardInEditModeFamilySelector';
import {
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { initializePageLayout } from '@/page-layout/utils/initializePageLayout';
import { setDashboardEditMode } from '@/page-layout/utils/setDashboardEditMode';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';

const dashboardId = 'sales-dashboard';
const makeDashboardLayout = (widgets: ReturnType<typeof makeWidget>[]) => ({
  id: dashboardId,
  applicationId: 'application',
  createdAt: MOCKED_DATE,
  updatedAt: MOCKED_DATE,
  isFirstTabPinned: false,
  isSystemSideEffect: false,
  name: 'Sales',
  tabs: [makeTab('tab-1', widgets)],
  type: PageLayoutType.DASHBOARD,
  universalIdentifier: dashboardId,
});

it.each([
  { name: 'empty', widgets: [], startsEditing: true },
  {
    name: 'populated',
    widgets: [makeWidget('existing-widget', 0)],
    startsEditing: false,
  },
])(
  'initializes a $name dashboard once across rendering surfaces',
  ({ widgets, startsEditing }) => {
    const store = createStore();
    const instanceId = dashboardId;
    const pageLayout = makeDashboardLayout(widgets);
    const editMode =
      isDashboardInEditModeFamilySelector.selectorFamily(instanceId);
    const editingWidgetId = pageLayoutEditingWidgetIdComponentState.atomFamily({
      instanceId,
    });
    const draft = pageLayoutDraftComponentState.atomFamily({ instanceId });

    initializePageLayout({ store, instanceId, pageLayout });
    expect(store.get(editMode)).toBe(startsEditing);

    setDashboardEditMode({ store, pageLayoutId: instanceId, isEditing: true });
    store.set(editingWidgetId, 'unsaved-widget');
    store.set(draft, (current) => ({ ...current, name: 'Sales forecast' }));
    initializePageLayout({ store, instanceId, pageLayout });

    expect(store.get(editMode)).toBe(true);
    expect(store.get(editingWidgetId)).toBe('unsaved-widget');
    expect(store.get(draft).name).toBe('Sales forecast');
  },
);

it('preserves the widget being edited when an empty dashboard finishes loading', () => {
  const store = createStore();
  const editingWidgetId = pageLayoutEditingWidgetIdComponentState.atomFamily({
    instanceId: dashboardId,
  });

  setDashboardEditMode({ store, pageLayoutId: dashboardId, isEditing: true });
  store.set(editingWidgetId, 'unsaved-widget');
  initializePageLayout({
    store,
    instanceId: dashboardId,
    pageLayout: makeDashboardLayout([]),
  });

  expect(store.get(editingWidgetId)).toBe('unsaved-widget');
});
