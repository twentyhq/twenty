import { EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT } from '@/conditional-availability/conditional-availability-user-context/constants/EmptyConditionalAvailabilityCurrentUserContext';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { buildWidgetVisibilityContext } from '@/page-layout/utils/buildWidgetVisibilityContext';
import { getTabsWithVisibleWidgets } from '@/page-layout/utils/getTabsWithVisibleWidgets';
import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  FeatureFlagKey,
  PageLayoutTabLayoutMode,
  WidgetConfigurationType,
  WidgetType,
} from '~/generated-metadata/graphql';

describe('getTabsWithVisibleWidgets', () => {
  const createMockWidget = (
    id: string,
    conditionalDisplay?: any,
  ): PageLayoutTab['widgets'][0] => ({
    isSystemSideEffect: false,
    universalIdentifier: 'universal-identifier-mock',
    __typename: 'PageLayoutWidget',
    id,
    applicationId: '',
    isActive: true,
    pageLayoutTabId: 'tab-1',
    title: `Widget ${id}`,
    type: WidgetType.FIELDS,
    objectMetadataId: null,
    position: {
      layoutMode: PageLayoutTabLayoutMode.GRID,
      __typename: 'PageLayoutWidgetGridPosition',
      row: 0,
      column: 0,
      rowSpan: 1,
      columnSpan: 1,
    },
    configuration: {
      __typename: 'FieldsConfiguration',
      configurationType: WidgetConfigurationType.FIELDS,
      viewId: null,
    },
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    deletedAt: null,
    conditionalDisplay,
  });

  const createMockTab = (
    id: string,
    widgets: PageLayoutTab['widgets'],
  ): PageLayoutTab => ({
    isSystemSideEffect: false,
    universalIdentifier: 'universal-identifier-mock',
    __typename: 'PageLayoutTab',
    applicationId: '',
    id,
    isActive: true,
    pageLayoutId: 'page-layout-1',
    title: `Tab ${id}`,
    position: 0,
    widgets,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    deletedAt: null,
  });

  describe('in read mode', () => {
    it('should filter out tabs with no visible widgets', () => {
      const tabs = [
        createMockTab('tab-1', [createMockWidget('widget-1')]),
        createMockTab('tab-2', [
          createMockWidget('widget-2', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
        createMockTab('tab-3', [createMockWidget('widget-3')]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('tab-1');
      expect(result[0].widgets).toHaveLength(1);
      expect(result[1].id).toBe('tab-3');
      expect(result[1].widgets).toHaveLength(1);
    });

    it('should keep tabs with at least one visible widget', () => {
      const tabs = [
        createMockTab('tab-1', [
          createMockWidget('widget-1'),
          createMockWidget('widget-2', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].widgets).toHaveLength(1);
      expect(result[0].widgets[0].id).toBe('widget-1');
    });

    it('should return first tab when all tabs have no visible widgets', () => {
      const tabs = [
        createMockTab('tab-1', [
          createMockWidget('widget-1', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
        createMockTab('tab-2', [
          createMockWidget('widget-2', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('tab-1');
      expect(result[0].widgets).toHaveLength(0);
    });

    it('should filter out tabs with no widgets when other tabs have widgets', () => {
      const tabs = [
        createMockTab('tab-1', []),
        createMockTab('tab-2', [createMockWidget('widget-2')]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('tab-2');
      expect(result[0].widgets).toHaveLength(1);
    });

    it('should return first tab when all tabs have no widgets', () => {
      const tabs = [createMockTab('tab-1', []), createMockTab('tab-2', [])];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('tab-1');
      expect(result[0].widgets).toHaveLength(0);
    });
  });

  describe('in edit mode', () => {
    it('should keep all tabs even if they have no visible widgets', () => {
      const tabs = [
        createMockTab('tab-1', [createMockWidget('widget-1')]),
        createMockTab('tab-2', [
          createMockWidget('widget-2', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
        createMockTab('tab-3', [createMockWidget('widget-3')]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: true,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(3);
      expect(result.map((t) => t.id)).toEqual(['tab-1', 'tab-2', 'tab-3']);
    });

    it('should not filter widgets in edit mode', () => {
      const tabs = [
        createMockTab('tab-1', [
          createMockWidget('widget-1'),
          createMockWidget('widget-2', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: true,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].widgets).toHaveLength(2);
      expect(result[0].widgets[0].id).toBe('widget-1');
      expect(result[0].widgets[1].id).toBe('widget-2');
    });

    it('should keep tabs with no widgets', () => {
      const tabs = [createMockTab('tab-1', []), createMockTab('tab-2', [])];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: true,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(2);
    });

    it('should keep all widgets even when they would be hidden in read mode', () => {
      const tabs = [
        createMockTab('tab-1', [
          createMockWidget('widget-1', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
        createMockTab('tab-2', [
          createMockWidget('widget-2', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: true,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(2);
      expect(result[0].widgets).toHaveLength(1);
      expect(result[1].widgets).toHaveLength(1);
    });
  });

  describe('edge cases', () => {
    it('should handle empty tabs array', () => {
      const result = getTabsWithVisibleWidgets({
        tabs: [],
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(0);
    });

    it('should not mutate the original tabs array', () => {
      const tabs = [
        createMockTab('tab-1', [
          createMockWidget('widget-1', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
      ];
      const originalLength = tabs.length;
      const originalWidgetsLength = tabs[0].widgets.length;

      getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(tabs).toHaveLength(originalLength);
      expect(tabs[0].widgets).toHaveLength(originalWidgetsLength);
    });

    it('should handle mixed scenarios with multiple widgets per tab', () => {
      const tabs = [
        createMockTab('tab-1', [
          createMockWidget('widget-1'),
          createMockWidget('widget-2'),
          createMockWidget('widget-3', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
        createMockTab('tab-2', [
          createMockWidget('widget-4', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
          createMockWidget('widget-5', {
            and: [{ '===': [{ var: 'device' }, 'MOBILE'] }],
          }),
        ]),
        createMockTab('tab-3', [
          createMockWidget('widget-6'),
          createMockWidget('widget-7', {
            and: [{ '===': [{ var: 'device' }, 'DESKTOP'] }],
          }),
        ]),
      ];

      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('tab-1');
      expect(result[0].widgets).toHaveLength(2);
      expect(result[1].id).toBe('tab-3');
      expect(result[1].widgets).toHaveLength(2);
    });
  });

  describe('with record-gated widgets', () => {
    const createRecordGatedWidget = (
      id: string,
      conditionalAvailabilityExpression: string,
    ): PageLayoutTab['widgets'][0] => ({
      ...createMockWidget(id),
      conditionalAvailabilityExpression,
    });

    // `noneEquals`, not `not everyEquals`: they differ on the empty selection held until the record loads.
    const sentOnlyTab = () =>
      createMockTab('sent-only', [
        createRecordGatedWidget(
          'widget-1',
          'noneEquals(selectedRecords, "status", "DRAFT")',
        ),
      ]);

    it('should drop a tab whose widgets are all gated out by the selected record', () => {
      const result = getTabsWithVisibleWidgets({
        tabs: [sentOnlyTab(), createMockTab('always', [createMockWidget('w')])],
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
          targetRecord: { id: 'record-1', status: 'DRAFT' },
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('always');
    });

    it('should keep a tab whose widgets the selected record allows', () => {
      const result = getTabsWithVisibleWidgets({
        tabs: [sentOnlyTab(), createMockTab('always', [createMockWidget('w')])],
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
          targetRecord: { id: 'record-1', status: 'SENT' },
        }),
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('sent-only');
    });

    // The record arrives after first render; the second tab keeps the all-empty fallback from masking the result.
    it('should drop a record-gated tab while no record is given', () => {
      const result = getTabsWithVisibleWidgets({
        tabs: [sentOnlyTab(), createMockTab('always', [createMockWidget('w')])],
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('always');
    });

    it('should drop a positively gated tab while no record is given', () => {
      const result = getTabsWithVisibleWidgets({
        tabs: [
          createMockTab('draft-only', [
            createRecordGatedWidget(
              'widget-1',
              'everyEquals(selectedRecords, "status", "DRAFT")',
            ),
          ]),
          createMockTab('always', [createMockWidget('w')]),
        ],
        isEditMode: false,
        context: buildWidgetVisibilityContext({
          currentUserContext:
            EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          isMobile: false,
          isInSidePanel: false,
        }),
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('always');
    });
  });

  describe('with a tab rule', () => {
    const buildContext = ({
      isWidgetConditionalAvailabilityEnabled,
      isMobile,
    }: {
      isWidgetConditionalAvailabilityEnabled: boolean;
      isMobile: boolean;
    }) =>
      buildWidgetVisibilityContext({
        currentUserContext: {
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          featureFlags: {
            [FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED]:
              isWidgetConditionalAvailabilityEnabled,
          },
        },
        isMobile,
        isInSidePanel: false,
      });

    const tabs = [
      {
        ...createMockTab('mobile-only', [createMockWidget('widget-1')]),
        conditionalAvailability: buildDeviceConditionalEvaluationNode('MOBILE'),
      },
      createMockTab('always', [createMockWidget('widget-2')]),
    ];

    it('should drop a tab whose rule does not match', () => {
      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildContext({
          isWidgetConditionalAvailabilityEnabled: true,
          isMobile: false,
        }),
      });

      expect(result.map((tab) => tab.id)).toEqual(['always']);
    });

    it('should keep a tab whose rule matches', () => {
      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildContext({
          isWidgetConditionalAvailabilityEnabled: true,
          isMobile: true,
        }),
      });

      expect(result.map((tab) => tab.id)).toEqual(['mobile-only', 'always']);
    });

    it('should ignore the tab rule when the feature flag is off', () => {
      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: false,
        context: buildContext({
          isWidgetConditionalAvailabilityEnabled: false,
          isMobile: false,
        }),
      });

      expect(result.map((tab) => tab.id)).toEqual(['mobile-only', 'always']);
    });

    it('should show a tab hidden by its rule in edit mode', () => {
      const result = getTabsWithVisibleWidgets({
        tabs,
        isEditMode: true,
        context: buildContext({
          isWidgetConditionalAvailabilityEnabled: true,
          isMobile: false,
        }),
      });

      expect(result.map((tab) => tab.id)).toEqual(['mobile-only', 'always']);
    });
  });
});
