import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  AggregateOperations,
  ViewOpenRecordIn,
  ViewType,
} from 'twenty-shared/types';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { getPageLayoutWidgetLayoutAndView } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout-and-view.util';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const STANDARD_APPLICATION_ID = '20202020-0000-4000-8000-000000000002';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000003';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000004';
const OBJECT_METADATA_ID = '20202020-0000-4000-8000-000000000005';
const OBJECT_METADATA_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000006';
const FIELD_METADATA_ID = '20202020-0000-4000-8000-000000000007';
const VIEW_ID = '20202020-0000-4000-8000-000000000008';
const VIEW_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000009';
const MISSING_VIEW_ID = '20202020-0000-4000-8000-00000000000a';
const CALLER_USER_WORKSPACE_ID = '20202020-0000-4000-8000-00000000000b';
const OTHER_USER_WORKSPACE_ID = '20202020-0000-4000-8000-00000000000c';
const CALLER_USER_ID = '20202020-0000-4000-8000-00000000000d';
const CALLER_WORKSPACE_MEMBER_ID = '20202020-0000-4000-8000-00000000000e';

const callerAuthContext = buildUserAuthContext({
  workspace: { id: WORKSPACE_ID } as NonNullable<RawAuthContext['workspace']>,
  userWorkspaceId: CALLER_USER_WORKSPACE_ID,
  user: { id: CALLER_USER_ID } as NonNullable<RawAuthContext['user']>,
  workspaceMemberId: CALLER_WORKSPACE_MEMBER_ID,
  workspaceMember: { id: CALLER_WORKSPACE_MEMBER_ID } as NonNullable<
    RawAuthContext['workspaceMember']
  >,
  userSessionVariant: 'standard',
});

const buildFlatView = ({
  type,
  overrides = null,
  isActive = true,
  isPrivate = false,
  createdByUserWorkspaceId = null,
}: Pick<FlatView, 'type'> &
  Partial<
    Pick<
      FlatView,
      'overrides' | 'isActive' | 'isPrivate' | 'createdByUserWorkspaceId'
    >
  >): FlatView => ({
  id: VIEW_ID,
  universalIdentifier: VIEW_UNIVERSAL_IDENTIFIER,
  workspaceId: WORKSPACE_ID,
  applicationId: STANDARD_APPLICATION_ID,
  applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  objectMetadataId: OBJECT_METADATA_ID,
  name: 'Related records',
  icon: 'IconTable',
  type,
  key: null,
  position: 0,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  kanbanAggregateOperation: null,
  kanbanAggregateOperationFieldMetadataId: null,
  calendarLayout: null,
  calendarFieldMetadataId: null,
  calendarEndFieldMetadataId: null,
  listPinnedFieldMetadataId: null,
  mainGroupByFieldMetadataId: null,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  presetFilter: null,
  kanbanColumnWidth: null,
  groupLoadLimit: DEFAULT_VIEW_GROUP_LOAD_LIMIT,
  anyFieldFilterValue: null,
  isPrivate,
  isActive,
  isSystemSideEffect: false,
  createdByUserWorkspaceId,
  overrides,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  deletedAt: null,
  viewFieldIds: [],
  viewFieldGroupIds: [],
  viewFilterIds: [],
  viewFilterGroupIds: [],
  viewSortIds: [],
  viewGroupIds: [],
  navigationMenuItemIds: [],
  viewFieldUniversalIdentifiers: [],
  viewFieldGroupUniversalIdentifiers: [],
  viewFilterUniversalIdentifiers: [],
  viewFilterGroupUniversalIdentifiers: [],
  viewSortUniversalIdentifiers: [],
  viewGroupUniversalIdentifiers: [],
  navigationMenuItemUniversalIdentifiers: [],
  objectMetadataUniversalIdentifier: OBJECT_METADATA_UNIVERSAL_IDENTIFIER,
  kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
  calendarFieldMetadataUniversalIdentifier: null,
  calendarEndFieldMetadataUniversalIdentifier: null,
  listPinnedFieldMetadataUniversalIdentifier: null,
  mainGroupByFieldMetadataUniversalIdentifier: null,
  universalOverrides: null,
});

const buildFlatViewMaps = (flatView: FlatView): FlatEntityMaps<FlatView> =>
  addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: flatView,
    flatEntityMaps: createEmptyFlatEntityMaps(),
  });

const EMPTY_FLAT_VIEW_MAPS: FlatEntityMaps<FlatView> =
  createEmptyFlatEntityMaps();

const getLayout = ({
  configuration,
  flatViewMaps = EMPTY_FLAT_VIEW_MAPS,
}: {
  configuration: FlatPageLayoutWidget['configuration'];
  flatViewMaps?: FlatEntityMaps<FlatView>;
}) =>
  getPageLayoutWidgetLayoutAndView({
    configuration,
    flatViewMaps,
  }).layout;

const getTableModeLayoutAndView = (flatView: FlatView) =>
  getPageLayoutWidgetLayoutAndView({
    configuration: {
      configurationType: WidgetConfigurationType.FIELD,
      fieldMetadataId: FIELD_METADATA_ID,
      fieldDisplayMode: FieldDisplayMode.TABLE,
      viewId: VIEW_ID,
    },
    flatViewMaps: buildFlatViewMaps(flatView),
  });

describe('getPageLayoutWidgetLayoutAndView', () => {
  it('gives CARD for a field widget in card mode', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.CARD,
        },
      }),
    ).toBe('CARD');
  });

  it('ignores the view a field widget in card mode still stores', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.CARD,
          viewId: VIEW_ID,
        },
        flatViewMaps: buildFlatViewMaps(
          buildFlatView({ type: ViewType.KANBAN_WIDGET }),
        ),
      }),
    ).toBe('CARD');
  });

  it('gives FIELD for a field widget in view mode', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.VIEW,
        },
      }),
    ).toBe('FIELD');
  });

  it('gives KANBAN for a field widget in table mode backed by a kanban widget view', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          viewId: VIEW_ID,
        },
        flatViewMaps: buildFlatViewMaps(
          buildFlatView({ type: ViewType.KANBAN_WIDGET }),
        ),
      }),
    ).toBe('KANBAN');
  });

  it('gives TABLE for a field widget in table mode whose view is missing from the maps', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          viewId: MISSING_VIEW_ID,
        },
        flatViewMaps: buildFlatViewMaps(
          buildFlatView({ type: ViewType.KANBAN_WIDGET }),
        ),
      }),
    ).toBe('TABLE');
  });

  it.each([
    [ViewType.KANBAN, 'KANBAN'],
    [ViewType.LIST, 'LIST'],
    [ViewType.CALENDAR, 'CALENDAR'],
    [ViewType.TABLE, 'TABLE'],
  ])(
    'gives the layout of a plain %s view behind a field widget in table mode',
    (type, expectedLayout) => {
      expect(getTableModeLayoutAndView(buildFlatView({ type })).layout).toBe(
        expectedLayout,
      );
    },
  );

  it('gives TABLE when the view behind a field widget in table mode is inactive', () => {
    expect(
      getTableModeLayoutAndView(
        buildFlatView({ type: ViewType.KANBAN_WIDGET, isActive: false }),
      ),
    ).toEqual({ layout: 'TABLE', view: null });
  });

  it('gives TABLE when the view behind a field widget in table mode is deactivated through an override', () => {
    expect(
      getTableModeLayoutAndView(
        buildFlatView({
          type: ViewType.KANBAN_WIDGET,
          overrides: {
            [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
              isActive: false,
            },
          },
        }),
      ),
    ).toEqual({ layout: 'TABLE', view: null });
  });

  it('gives TABLE when the view behind a field widget in table mode is private to another user', () => {
    expect(
      workspaceAuthContextStorage.run(callerAuthContext, () =>
        getTableModeLayoutAndView(
          buildFlatView({
            type: ViewType.KANBAN_WIDGET,
            isPrivate: true,
            createdByUserWorkspaceId: OTHER_USER_WORKSPACE_ID,
          }),
        ),
      ),
    ).toEqual({ layout: 'TABLE', view: null });
  });

  it('gives the view layout when the view behind a field widget in table mode is private to the caller', () => {
    expect(
      workspaceAuthContextStorage.run(callerAuthContext, () =>
        getTableModeLayoutAndView(
          buildFlatView({
            type: ViewType.KANBAN_WIDGET,
            isPrivate: true,
            createdByUserWorkspaceId: CALLER_USER_WORKSPACE_ID,
          }),
        ),
      ),
    ).toMatchObject({ layout: 'KANBAN', view: { id: VIEW_ID } });
  });

  it('hides a deleted view still referenced by a widget', () => {
    const deletedView = {
      ...buildFlatView({ type: ViewType.KANBAN_WIDGET }),
      deletedAt: new Date().toISOString(),
    };
    expect(getTableModeLayoutAndView(deletedView)).toEqual({
      layout: 'TABLE',
      view: null,
    });
  });

  it('returns the view of a fields widget without assigning a record table layout', () => {
    const view = buildFlatView({ type: ViewType.FIELDS_WIDGET });
    expect(
      getPageLayoutWidgetLayoutAndView({
        configuration: {
          configurationType: WidgetConfigurationType.FIELDS,
          viewId: VIEW_ID,
          newFieldDefaultVisibility: null,
        },
        flatViewMaps: buildFlatViewMaps(view),
      }),
    ).toMatchObject({ layout: null, view: { id: VIEW_ID } });
  });

  it('still gives FIELD for a field widget in table mode without a view id', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        },
      }),
    ).toBe('FIELD');
  });

  it('gives LIST for a record table widget backed by a list widget view', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: VIEW_ID,
        },
        flatViewMaps: buildFlatViewMaps(
          buildFlatView({ type: ViewType.LIST_WIDGET }),
        ),
      }),
    ).toBe('LIST');
  });

  it('gives TABLE for a record table widget without a view', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
        },
      }),
    ).toBe('TABLE');
  });

  it('gives TABLE for a record table widget whose view is missing from the maps', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: MISSING_VIEW_ID,
        },
      }),
    ).toBe('TABLE');
  });

  it('honours a type override on a view stored as a table widget view', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          viewId: VIEW_ID,
        },
        flatViewMaps: buildFlatViewMaps(
          buildFlatView({
            type: ViewType.TABLE_WIDGET,
            overrides: {
              [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
                type: ViewType.KANBAN_WIDGET,
              },
            },
          }),
        ),
      }),
    ).toBe('KANBAN');
  });

  it.each([ViewType.FIELDS_WIDGET, ViewType.INBOX])(
    'falls back to TABLE for a %s view, which has no widget layout',
    (type) => {
      expect(
        getLayout({
          configuration: {
            configurationType: WidgetConfigurationType.RECORD_TABLE,
            viewId: VIEW_ID,
          },
          flatViewMaps: buildFlatViewMaps(buildFlatView({ type })),
        }),
      ).toBe('TABLE');
    },
  );

  it('gives null for a widget that is not a view widget', () => {
    expect(
      getLayout({
        configuration: {
          configurationType: WidgetConfigurationType.AGGREGATE_CHART,
          aggregateFieldMetadataId: FIELD_METADATA_ID,
          aggregateOperation: AggregateOperations.SUM,
        },
      }),
    ).toBeNull();
  });
});
