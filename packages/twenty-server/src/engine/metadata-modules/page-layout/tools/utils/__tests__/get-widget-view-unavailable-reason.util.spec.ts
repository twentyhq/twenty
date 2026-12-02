import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  FieldMetadataType,
  PageLayoutType,
  RelationType,
  ViewFilterOperand,
  ViewOpenRecordIn,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { fromPageLayoutWidgetConfigurationToUniversalConfiguration } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/from-page-layout-widget-configuration-to-universal-configuration.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type PageLayoutWidgetConfigurationTypeSettings } from 'src/engine/metadata-modules/page-layout-widget/types/page-layout-widget-configuration.type';
import {
  type PageLayoutWidgetViewToolContext,
  type WidgetViewState,
} from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { getWidgetViewUnavailableReason } from 'src/engine/metadata-modules/page-layout/tools/utils/get-widget-view-unavailable-reason.util';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const APPLICATION_ID = '20202020-0000-4000-8000-000000000002';
const COMPANY_OBJECT_ID = '20202020-0000-4000-8000-000000000003';
const OPPORTUNITY_OBJECT_ID = '20202020-0000-4000-8000-000000000004';
const WORKSPACE_MEMBER_OBJECT_ID = '20202020-0000-4000-8000-000000000005';
const TASK_OBJECT_ID = '20202020-0000-4000-8000-000000000006';
const TASK_TARGET_OBJECT_ID = '20202020-0000-4000-8000-000000000007';
const COMPANY_OPPORTUNITIES_FIELD_ID = '20202020-0000-4000-8000-000000000011';
const COMPANY_ACCOUNT_OWNER_FIELD_ID = '20202020-0000-4000-8000-000000000012';
const COMPANY_NAME_FIELD_ID = '20202020-0000-4000-8000-000000000013';
const OPPORTUNITY_COMPANY_FIELD_ID = '20202020-0000-4000-8000-000000000014';
const WORKSPACE_MEMBER_ACCOUNT_OWNER_FOR_COMPANIES_FIELD_ID =
  '20202020-0000-4000-8000-000000000015';
const MISSING_FIELD_ID = '20202020-0000-4000-8000-000000000016';
const TASK_TASK_TARGETS_FIELD_ID = '20202020-0000-4000-8000-000000000017';
const TASK_TARGET_TASK_FIELD_ID = '20202020-0000-4000-8000-000000000018';
const TASK_TARGET_TARGET_COMPANY_FIELD_ID =
  '20202020-0000-4000-8000-000000000019';
const COMPANY_EMPLOYEES_FIELD_ID = '20202020-0000-4000-8000-000000000020';
const PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000021';
const PAGE_LAYOUT_TAB_ID = '20202020-0000-4000-8000-000000000022';
const WIDGET_ID = '20202020-0000-4000-8000-000000000023';
const WIDGET_VIEW_ID = '20202020-0000-4000-8000-000000000031';
const TARGET_MORPH_ID = '20202020-0000-4000-8000-000000000032';
const ANCHOR_VIEW_FILTER_ID = '20202020-0000-4000-8000-000000000041';
const OTHER_USER_WORKSPACE_ID = '20202020-0000-4000-8000-000000000051';
const CALLER_USER_WORKSPACE_ID = '20202020-0000-4000-8000-000000000052';
const CALLER_USER_ID = '20202020-0000-4000-8000-000000000053';
const CALLER_WORKSPACE_MEMBER_ID = '20202020-0000-4000-8000-000000000054';
const CREATED_AT = '2026-11-01T00:00:00.000Z';
const WIDGET_TITLE = 'Opportunities';

const ANCHOR_VALUE = '{"isCurrentRecordSelected":true,"selectedRecordIds":[]}';

const companyFlatFieldMetadatas = [
  getFlatFieldMetadataMock({
    id: COMPANY_OPPORTUNITIES_FIELD_ID,
    universalIdentifier: COMPANY_OPPORTUNITIES_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'opportunities',
    relationTargetObjectMetadataId: OPPORTUNITY_OBJECT_ID,
    relationTargetFieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
    settings: { relationType: RelationType.ONE_TO_MANY },
  }),
  getFlatFieldMetadataMock({
    id: COMPANY_ACCOUNT_OWNER_FIELD_ID,
    universalIdentifier: COMPANY_ACCOUNT_OWNER_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'accountOwner',
    relationTargetObjectMetadataId: WORKSPACE_MEMBER_OBJECT_ID,
    relationTargetFieldMetadataId:
      WORKSPACE_MEMBER_ACCOUNT_OWNER_FOR_COMPANIES_FIELD_ID,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'accountOwnerId',
    },
  }),
  getFlatFieldMetadataMock({
    id: COMPANY_NAME_FIELD_ID,
    universalIdentifier: COMPANY_NAME_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    type: FieldMetadataType.TEXT,
    name: 'name',
  }),
  getFlatFieldMetadataMock({
    id: COMPANY_EMPLOYEES_FIELD_ID,
    universalIdentifier: COMPANY_EMPLOYEES_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    type: FieldMetadataType.NUMBER,
    name: 'employees',
  }),
];

const taskFlatFieldMetadatas = [
  getFlatFieldMetadataMock({
    id: TASK_TASK_TARGETS_FIELD_ID,
    universalIdentifier: TASK_TASK_TARGETS_FIELD_ID,
    objectMetadataId: TASK_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'taskTargets',
    relationTargetObjectMetadataId: TASK_TARGET_OBJECT_ID,
    relationTargetFieldMetadataId: TASK_TARGET_TASK_FIELD_ID,
    settings: {
      relationType: RelationType.ONE_TO_MANY,
      junctionTargetFieldId: TASK_TARGET_TARGET_COMPANY_FIELD_ID,
    },
  }),
  getFlatFieldMetadataMock({
    id: TASK_TARGET_TARGET_COMPANY_FIELD_ID,
    universalIdentifier: TASK_TARGET_TARGET_COMPANY_FIELD_ID,
    objectMetadataId: TASK_TARGET_OBJECT_ID,
    type: FieldMetadataType.MORPH_RELATION,
    name: 'targetCompany',
    morphId: TARGET_MORPH_ID,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'targetCompanyId',
    },
  }),
];

const companyFlatObjectMetadata = getFlatObjectMetadataMock({
  id: COMPANY_OBJECT_ID,
  universalIdentifier: COMPANY_OBJECT_ID,
  nameSingular: 'company',
  namePlural: 'companies',
  labelSingular: 'Company',
  labelPlural: 'Companies',
  fieldIds: companyFlatFieldMetadatas.map(({ id }) => id),
});

const opportunityFlatObjectMetadata = getFlatObjectMetadataMock({
  id: OPPORTUNITY_OBJECT_ID,
  universalIdentifier: OPPORTUNITY_OBJECT_ID,
  nameSingular: 'opportunity',
  namePlural: 'opportunities',
  labelSingular: 'Opportunity',
  labelPlural: 'Opportunities',
});

const buildFlatView = (overrides: Partial<FlatView> = {}): FlatView => ({
  id: WIDGET_VIEW_ID,
  universalIdentifier: WIDGET_VIEW_ID,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  objectMetadataId: OPPORTUNITY_OBJECT_ID,
  name: 'Opportunities',
  icon: 'IconTable',
  type: ViewType.TABLE_WIDGET,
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
  isPrivate: false,
  isActive: true,
  isSystemSideEffect: false,
  createdByUserWorkspaceId: null,
  overrides: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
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
  objectMetadataUniversalIdentifier: OPPORTUNITY_OBJECT_ID,
  kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
  calendarFieldMetadataUniversalIdentifier: null,
  calendarEndFieldMetadataUniversalIdentifier: null,
  listPinnedFieldMetadataUniversalIdentifier: null,
  mainGroupByFieldMetadataUniversalIdentifier: null,
  universalOverrides: null,
  ...overrides,
});

const ANCHOR_VIEW_FILTER: FlatViewFilter = {
  id: ANCHOR_VIEW_FILTER_ID,
  universalIdentifier: ANCHOR_VIEW_FILTER_ID,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  viewId: WIDGET_VIEW_ID,
  viewUniversalIdentifier: WIDGET_VIEW_ID,
  fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
  fieldMetadataUniversalIdentifier: OPPORTUNITY_COMPANY_FIELD_ID,
  operand: ViewFilterOperand.IS,
  value: ANCHOR_VALUE,
  subFieldName: null,
  viewFilterGroupId: null,
  viewFilterGroupUniversalIdentifier: null,
  positionInViewFilterGroup: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  deletedAt: null,
};

const buildFlatEntityMapsOf = <TFlatEntity extends SyncableFlatEntity>(
  flatEntities: TFlatEntity[],
) =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

const buildFlatWidget = ({
  type,
  configuration,
}: Pick<
  FlatPageLayoutWidget,
  'type' | 'configuration'
>): FlatPageLayoutWidget => ({
  id: WIDGET_ID,
  universalIdentifier: WIDGET_ID,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  pageLayoutTabId: PAGE_LAYOUT_TAB_ID,
  pageLayoutTabUniversalIdentifier: PAGE_LAYOUT_TAB_ID,
  title: WIDGET_TITLE,
  type,
  objectMetadataId: null,
  objectMetadataUniversalIdentifier: null,
  position: null,
  configuration,
  universalConfiguration:
    fromPageLayoutWidgetConfigurationToUniversalConfiguration({
      configuration,
      fieldMetadataUniversalIdentifierById: {},
    }),
  conditionalDisplay: null,
  conditionalAvailabilityExpression: null,
  conditionalAvailability: null,
  isActive: true,
  isSystemSideEffect: false,
  overrides: null,
  universalOverrides: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  deletedAt: null,
});

const buildFieldWidget = (
  configuration: Omit<
    PageLayoutWidgetConfigurationTypeSettings<WidgetConfigurationType.FIELD>,
    'configurationType'
  >,
) =>
  buildFlatWidget({
    type: WidgetType.FIELD,
    configuration: {
      configurationType: WidgetConfigurationType.FIELD,
      ...configuration,
    },
  });

const buildRecordTableWidget = (viewId?: string) =>
  buildFlatWidget({
    type: WidgetType.RECORD_TABLE,
    configuration: {
      configurationType: WidgetConfigurationType.RECORD_TABLE,
      viewId,
    },
  });

const buildContext = ({
  flatWidget,
  pageLayout,
  widgetViewState,
  flatViews = [],
  flatViewFilters = [],
}: {
  flatWidget: FlatPageLayoutWidget;
  pageLayout?: Partial<PageLayoutWidgetViewToolContext['pageLayout']>;
  widgetViewState?: WidgetViewState;
  flatViews?: FlatView[];
  flatViewFilters?: FlatViewFilter[];
}): PageLayoutWidgetViewToolContext => ({
  flatWidget,
  pageLayout: {
    id: PAGE_LAYOUT_ID,
    type: PageLayoutType.RECORD_PAGE,
    flatObjectMetadata: companyFlatObjectMetadata,
    ...pageLayout,
  },
  widgetViewState,
  flatEntityMaps: {
    flatPageLayoutWidgetMaps: createEmptyFlatEntityMaps(),
    flatPageLayoutTabMaps: createEmptyFlatEntityMaps(),
    flatPageLayoutMaps: createEmptyFlatEntityMaps(),
    flatObjectMetadataMaps: buildFlatEntityMapsOf([
      opportunityFlatObjectMetadata,
    ]),
    flatFieldMetadataMaps: buildFlatEntityMapsOf([
      ...companyFlatFieldMetadatas,
      ...taskFlatFieldMetadatas,
    ]),
    flatViewMaps: buildFlatEntityMapsOf(flatViews),
    flatViewFieldMaps: createEmptyFlatEntityMaps(),
    flatViewFilterMaps: buildFlatEntityMapsOf(flatViewFilters),
    flatViewFilterGroupMaps: createEmptyFlatEntityMaps(),
    flatViewSortMaps: createEmptyFlatEntityMaps(),
  },
});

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

const buildCardWidgetContextWithStoredView = (flatView: FlatView) =>
  buildContext({
    flatWidget: buildFieldWidget({
      fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
      fieldDisplayMode: FieldDisplayMode.CARD,
      viewId: WIDGET_VIEW_ID,
    }),
    flatViews: [flatView],
    flatViewFilters: [ANCHOR_VIEW_FILTER],
  });

describe('getWidgetViewUnavailableReason', () => {
  describe('field widgets shown inline', () => {
    it('says a many-to-one relation widget can only be displayed as FIELD or CARD', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildFieldWidget({
              fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.CARD,
            }),
          }),
        ),
      ).toContain(
        'can only be displayed as FIELD, CARD; it has no view settings',
      );
    });

    it('says a text field widget can only be displayed as FIELD or EDITOR', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildFieldWidget({
              fieldMetadataId: COMPANY_NAME_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.FIELD,
            }),
          }),
        ),
      ).toContain('can only be displayed as FIELD, EDITOR');
    });

    it('points a field widget with several display modes to update_page_layout_widget fieldDisplayMode', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildFieldWidget({
              fieldMetadataId: COMPANY_NAME_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.FIELD,
            }),
          }),
        ),
      ).toContain(
        'Change its layout with update_page_layout_widget fieldDisplayMode.',
      );
    });

    it('does not offer a display mode switch for a field widget that can only be displayed as FIELD', () => {
      const reason = getWidgetViewUnavailableReason(
        buildContext({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_EMPLOYEES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.FIELD,
          }),
        }),
      );

      expect(reason).toContain(
        'can only be displayed as FIELD; it has no view settings.',
      );
      expect(reason).not.toContain('update_page_layout_widget');
    });

    it('says a junction widget to a morph relation can only be displayed as FIELD or CARD', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildFieldWidget({
              fieldMetadataId: TASK_TASK_TARGETS_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.CARD,
            }),
          }),
        ),
      ).toContain('can only be displayed as FIELD, CARD');
    });

    it('says the field is gone when it is missing from the maps', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildFieldWidget({
              fieldMetadataId: MISSING_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.CARD,
            }),
          }),
        ),
      ).toContain(
        `The field shown by widget "${WIDGET_TITLE}" no longer exists`,
      );
    });

    it('points a one-to-many relation widget in CARD mode back to its restorable embedded view', () => {
      const reason = getWidgetViewUnavailableReason(
        buildContext({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
            viewId: WIDGET_VIEW_ID,
          }),
          flatViews: [buildFlatView()],
          flatViewFilters: [ANCHOR_VIEW_FILTER],
        }),
      );

      expect(reason).toContain(`Widget "${WIDGET_TITLE}" is shown as CARD`);
      expect(reason).toContain(
        `{"widgetId":"${WIDGET_ID}","fieldDisplayMode":"TABLE"}`,
      );
    });

    it('says the stored view of a one-to-many relation widget in CARD mode is private to another user', () => {
      const reason = workspaceAuthContextStorage.run(callerAuthContext, () =>
        getWidgetViewUnavailableReason(
          buildCardWidgetContextWithStoredView(
            buildFlatView({
              isPrivate: true,
              createdByUserWorkspaceId: OTHER_USER_WORKSPACE_ID,
            }),
          ),
        ),
      );

      expect(reason).toContain('is private to another user');
      expect(reason).not.toContain('"fieldDisplayMode":"TABLE"');
    });

    it('points the owner of a private stored view back to it', () => {
      const reason = workspaceAuthContextStorage.run(callerAuthContext, () =>
        getWidgetViewUnavailableReason(
          buildCardWidgetContextWithStoredView(
            buildFlatView({
              isPrivate: true,
              createdByUserWorkspaceId: CALLER_USER_WORKSPACE_ID,
            }),
          ),
        ),
      );

      expect(reason).toContain(`Widget "${WIDGET_TITLE}" is shown as CARD`);
      expect(reason).not.toContain('is private to another user');
    });

    it('says the stored view of a widget in CARD mode is inactive', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildCardWidgetContextWithStoredView(
            buildFlatView({ isActive: false }),
          ),
        ),
      ).toContain('no longer exists or is inactive');
    });

    it('names the regular stored view of a widget in CARD mode', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildCardWidgetContextWithStoredView(
            buildFlatView({ type: ViewType.TABLE, name: 'All Opportunities' }),
          ),
        ),
      ).toContain(
        `uses view "All Opportunities" (id ${WIDGET_VIEW_ID}), a regular TABLE view`,
      );
    });

    it('asks the user to pick a layout when the stored view of a one-to-many relation widget is not anchored to the relation', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildFieldWidget({
              fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.CARD,
              viewId: WIDGET_VIEW_ID,
            }),
            flatViews: [buildFlatView()],
          }),
        ),
      ).toContain('has no embedded view yet');
    });
  });

  describe('widgets without an embedded view', () => {
    it('says a many-to-one relation widget in table mode can only be displayed as FIELD or CARD', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildFieldWidget({
              fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.TABLE,
            }),
          }),
        ),
      ).toContain('can only be displayed as FIELD, CARD');
    });

    it('names the record page object in the Edit Layout hint', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({ flatWidget: buildRecordTableWidget() }),
        ),
      ).toContain(
        'Ask the user to open Edit Layout on a Company record, select the widget and pick Layout > Table',
      );
    });

    it('falls back to a generic record when the record page has no object', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildRecordTableWidget(),
            pageLayout: { flatObjectMetadata: undefined },
          }),
        ),
      ).toContain('open Edit Layout on a record,');
    });

    it('asks the user to pick the data source on a dashboard', () => {
      const reason = getWidgetViewUnavailableReason(
        buildContext({
          flatWidget: buildRecordTableWidget(),
          pageLayout: {
            type: PageLayoutType.DASHBOARD,
            flatObjectMetadata: undefined,
          },
        }),
      );

      expect(reason).toContain('has no embedded view yet');
      expect(reason).toContain('pick its data source');
    });
  });

  describe('view-backed widgets', () => {
    it('says the view is private to another user', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildRecordTableWidget(WIDGET_VIEW_ID),
            widgetViewState: { status: 'PRIVATE' },
          }),
        ),
      ).toContain('private to another user');
    });

    it('names the regular view a widget uses and points to upsert_complete_view', () => {
      const reason = getWidgetViewUnavailableReason(
        buildContext({
          flatWidget: buildRecordTableWidget(WIDGET_VIEW_ID),
          widgetViewState: {
            status: 'NOT_WIDGET_VIEW',
            flatView: buildFlatView({
              type: ViewType.KANBAN,
              name: 'By Stage',
            }),
          },
        }),
      );

      expect(reason).toContain(
        `uses view "By Stage" (id ${WIDGET_VIEW_ID}), a regular KANBAN view`,
      );
      expect(reason).toContain(
        `upsert_complete_view {"id":"${WIDGET_VIEW_ID}"}`,
      );
    });

    it('says the view no longer exists when it is missing', () => {
      expect(
        getWidgetViewUnavailableReason(
          buildContext({
            flatWidget: buildRecordTableWidget(WIDGET_VIEW_ID),
            widgetViewState: { status: 'MISSING' },
          }),
        ),
      ).toContain('no longer exists or is inactive');
    });
  });

  it('names the widget type of a widget that is not a view widget', () => {
    expect(
      getWidgetViewUnavailableReason(
        buildContext({
          flatWidget: buildFlatWidget({
            type: WidgetType.NOTES,
            configuration: { configurationType: WidgetConfigurationType.NOTES },
          }),
        }),
      ),
    ).toContain(`Widget "${WIDGET_TITLE}" is a NOTES widget`);
  });
});
