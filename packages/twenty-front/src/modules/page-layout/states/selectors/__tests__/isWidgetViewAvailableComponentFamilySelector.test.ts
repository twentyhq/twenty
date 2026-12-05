import { createStore } from 'jotai';

import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { recordTableWidgetViewDraftComponentState } from '@/page-layout/states/recordTableWidgetViewDraftComponentState';
import { isWidgetViewAvailableComponentFamilySelector } from '@/page-layout/states/selectors/isWidgetViewAvailableComponentFamilySelector';
import {
  makeDraft,
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { buildRecordTableWidgetViewSnapshot } from '@/page-layout/widgets/record-table/utils/buildRecordTableWidgetViewSnapshot';
import {
  WidgetConfigurationType,
  WidgetType,
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const instanceId = 'layout';
const widgetId = 'widget';
const snapshot = buildRecordTableWidgetViewSnapshot(
  getMockObjectMetadataItemOrThrow('company'),
);

describe('isWidgetViewAvailableComponentFamilySelector', () => {
  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
  });

  const isAvailable = ({
    widgetType = WidgetType.RECORD_TABLE,
    viewId = snapshot.view.id,
    isInEditMode = false,
  }: {
    widgetType?: WidgetType;
    viewId?: string | null;
    isInEditMode?: boolean;
  } = {}) =>
    store.get(
      isWidgetViewAvailableComponentFamilySelector.selectorFamily({
        instanceId,
        familyKey: { widgetId, widgetType, viewId, isInEditMode },
      }),
    );

  const setPersistedWidgets = (widgets: PageLayoutWidget[]) =>
    store.set(pageLayoutPersistedComponentState.atomFamily({ instanceId }), {
      ...makeDraft([makeTab('tab', widgets)]),
      applicationId: 'application',
      universalIdentifier: instanceId,
      isSystemSideEffect: false,
      createdAt: MOCKED_DATE,
      updatedAt: MOCKED_DATE,
      deletedAt: null,
    });

  it('updates when a configured view is added to or removed from visible metadata', () => {
    const views = metadataStoreState.atomFamily('views');
    store.set(views, {
      current: [snapshot.view],
      draft: [],
      status: 'up-to-date',
    });
    expect(isAvailable()).toBe(true);

    store.set(views, { current: [], draft: [], status: 'up-to-date' });
    expect(isAvailable()).toBe(false);
  });

  it.each([
    [WidgetType.RECORD_TABLE, false],
    [WidgetType.FIELD, true],
    [WidgetType.FIELDS, true],
  ])('handles an unconfigured %s widget', (widgetType, expected) => {
    expect(isAvailable({ widgetType, viewId: null })).toBe(expected);
  });

  it('previews a new FIELDS view but refuses a duplicate that still points to a missing saved view', () => {
    const newFields = { widgetType: WidgetType.FIELDS, isInEditMode: true };
    expect(isAvailable(newFields)).toBe(false);
    setPersistedWidgets([]);
    expect(isAvailable(newFields)).toBe(true);

    setPersistedWidgets([
      {
        ...makeWidget('original-widget', 0),
        configuration: {
          __typename: 'FieldsConfiguration',
          configurationType: WidgetConfigurationType.FIELDS,
          viewId: snapshot.view.id,
        },
      },
    ]);
    expect(isAvailable(newFields)).toBe(false);
  });

  it('previews a new view only in edit mode and never revives a missing persisted view from its draft', () => {
    setPersistedWidgets([]);
    store.set(
      recordTableWidgetViewDraftComponentState.atomFamily({ instanceId }),
      {
        [widgetId]: snapshot,
      },
    );
    expect(isAvailable({ isInEditMode: true })).toBe(true);
    expect(isAvailable()).toBe(false);
    expect(isAvailable({ isInEditMode: true, viewId: 'different-view' })).toBe(
      false,
    );

    setPersistedWidgets([
      {
        ...makeWidget(widgetId, 0),
        type: WidgetType.RECORD_TABLE,
        configuration: {
          __typename: 'RecordTableConfiguration',
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: snapshot.view.id,
        },
      },
    ]);
    expect(isAvailable({ isInEditMode: true })).toBe(false);
  });
});
