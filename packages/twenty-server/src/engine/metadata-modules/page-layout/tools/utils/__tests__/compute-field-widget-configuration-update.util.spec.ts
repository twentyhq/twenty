import { isNonEmptyString } from '@sniptt/guards';
import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  FieldMetadataType,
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
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { fromPageLayoutWidgetConfigurationToUniversalConfiguration } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/from-page-layout-widget-configuration-to-universal-configuration.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type PageLayoutWidgetConfigurationTypeSettings } from 'src/engine/metadata-modules/page-layout-widget/types/page-layout-widget-configuration.type';
import { computeFieldWidgetConfigurationUpdate } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-field-widget-configuration-update.util';
import { computeWidgetViewState } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-state.util';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const APPLICATION_ID = '20202020-0000-4000-8000-000000000002';
const COMPANY_OBJECT_ID = '20202020-0000-4000-8000-000000000003';
const OPPORTUNITY_OBJECT_ID = '20202020-0000-4000-8000-000000000004';
const WORKSPACE_MEMBER_OBJECT_ID = '20202020-0000-4000-8000-000000000005';
const COMPANY_OPPORTUNITIES_FIELD_ID = '20202020-0000-4000-8000-000000000011';
const COMPANY_ACCOUNT_OWNER_FIELD_ID = '20202020-0000-4000-8000-000000000012';
const OPPORTUNITY_COMPANY_FIELD_ID = '20202020-0000-4000-8000-000000000014';
const WORKSPACE_MEMBER_ACCOUNT_OWNER_FOR_COMPANIES_FIELD_ID =
  '20202020-0000-4000-8000-000000000015';
const WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID =
  '20202020-0000-4000-8000-000000000016';
const MISSING_FIELD_ID = '20202020-0000-4000-8000-000000000017';
const PAGE_LAYOUT_TAB_ID = '20202020-0000-4000-8000-000000000022';
const WIDGET_ID = '20202020-0000-4000-8000-000000000023';
const WIDGET_VIEW_ID = '20202020-0000-4000-8000-000000000031';
const MISSING_VIEW_ID = '20202020-0000-4000-8000-000000000032';
const ANCHOR_VIEW_FILTER_ID = '20202020-0000-4000-8000-000000000041';
const OTHER_USER_WORKSPACE_ID = '20202020-0000-4000-8000-000000000051';
const CALLER_USER_WORKSPACE_ID = '20202020-0000-4000-8000-000000000052';
const CALLER_USER_ID = '20202020-0000-4000-8000-000000000053';
const CALLER_WORKSPACE_MEMBER_ID = '20202020-0000-4000-8000-000000000054';
const CREATED_AT = '2026-11-01T00:00:00.000Z';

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
];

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
  title: 'Opportunities',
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

const RECORD_TABLE_WIDGET = buildFlatWidget({
  type: WidgetType.RECORD_TABLE,
  configuration: {
    configurationType: WidgetConfigurationType.RECORD_TABLE,
    viewId: WIDGET_VIEW_ID,
  },
});

const NOTES_WIDGET = buildFlatWidget({
  type: WidgetType.NOTES,
  configuration: { configurationType: WidgetConfigurationType.NOTES },
});

const computeUpdate = ({
  flatWidget,
  fieldDisplayMode,
  isUIEditable,
  flatViews = [],
  flatViewFilters = [],
}: {
  flatWidget: FlatPageLayoutWidget;
  fieldDisplayMode?: FieldDisplayMode;
  isUIEditable?: boolean;
  flatViews?: FlatView[];
  flatViewFilters?: FlatViewFilter[];
}) => {
  const flatEntityMaps = {
    flatPageLayoutWidgetMaps: createEmptyFlatEntityMaps(),
    flatPageLayoutTabMaps: createEmptyFlatEntityMaps(),
    flatPageLayoutMaps: createEmptyFlatEntityMaps(),
    flatObjectMetadataMaps: buildFlatEntityMapsOf([
      opportunityFlatObjectMetadata,
    ]),
    flatFieldMetadataMaps: buildFlatEntityMapsOf(companyFlatFieldMetadatas),
    flatViewMaps: buildFlatEntityMapsOf(flatViews),
    flatViewFieldMaps: createEmptyFlatEntityMaps(),
    flatViewFilterMaps: buildFlatEntityMapsOf(flatViewFilters),
    flatViewFilterGroupMaps: createEmptyFlatEntityMaps(),
    flatViewSortMaps: createEmptyFlatEntityMaps(),
  };
  const embeddedViewId =
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    ) && flatWidget.configuration.fieldDisplayMode === FieldDisplayMode.TABLE
      ? flatWidget.configuration.viewId
      : undefined;

  return computeFieldWidgetConfigurationUpdate({
    fieldDisplayMode,
    isUIEditable,
    context: {
      flatWidget,
      widgetViewState: isNonEmptyString(embeddedViewId)
        ? computeWidgetViewState({ viewId: embeddedViewId, flatEntityMaps })
        : undefined,
      flatEntityMaps,
    },
  });
};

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

const switchCardWidgetWithPrivateViewToTable = (
  createdByUserWorkspaceId: string,
) =>
  workspaceAuthContextStorage.run(callerAuthContext, () =>
    computeUpdate({
      flatWidget: buildFieldWidget({
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.CARD,
        viewId: WIDGET_VIEW_ID,
      }),
      fieldDisplayMode: FieldDisplayMode.TABLE,
      flatViews: [buildFlatView({ isPrivate: true, createdByUserWorkspaceId })],
      flatViewFilters: [ANCHOR_VIEW_FILTER],
    }),
  );

describe('computeFieldWidgetConfigurationUpdate', () => {
  describe('fieldDisplayMode', () => {
    it('refuses fieldDisplayMode on a widget that is not a field widget', () => {
      expect(() =>
        computeUpdate({
          flatWidget: RECORD_TABLE_WIDGET,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        }),
      ).toThrow('fieldDisplayMode only applies to Related Records');
    });

    it('refuses any layout but TABLE on a nested relation widget', () => {
      expect(() =>
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.TABLE,
            nestedRelationFieldMetadataId:
              WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID,
          }),
          fieldDisplayMode: FieldDisplayMode.CARD,
        }),
      ).toThrow('fieldDisplayMode must be TABLE');
    });

    it('keeps a nested relation widget on TABLE without looking for its view', () => {
      expect(
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.TABLE,
            nestedRelationFieldMetadataId:
              WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID,
          }),
          fieldDisplayMode: FieldDisplayMode.TABLE,
        }),
      ).toEqual({
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        nestedRelationFieldMetadataId:
          WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID,
      });
    });

    it('lists the layouts a many-to-one relation widget allows when TABLE is asked', () => {
      expect(() =>
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
          }),
          fieldDisplayMode: FieldDisplayMode.TABLE,
        }),
      ).toThrow(
        'Field "accountOwner" (RELATION) can be displayed as: FIELD, CARD.',
      );
    });

    it('switches a many-to-one relation widget to CARD', () => {
      expect(
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.FIELD,
          }),
          fieldDisplayMode: FieldDisplayMode.CARD,
        }),
      ).toEqual({
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.CARD,
      });
    });

    it('refuses a layout when the field of the widget no longer exists', () => {
      expect(() =>
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: MISSING_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.FIELD,
          }),
          fieldDisplayMode: FieldDisplayMode.CARD,
        }),
      ).toThrow('no longer exists');
    });

    it('switches a CARD widget back to TABLE when its stored view is restorable, keeping the field and the view', () => {
      expect(
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
            viewId: WIDGET_VIEW_ID,
          }),
          fieldDisplayMode: FieldDisplayMode.TABLE,
          flatViews: [buildFlatView()],
          flatViewFilters: [ANCHOR_VIEW_FILTER],
        }),
      ).toEqual({
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        viewId: WIDGET_VIEW_ID,
      });
    });

    it.each<{
      viewKind: string;
      flatView: FlatView;
      flatViewFilters: FlatViewFilter[];
    }>([
      {
        viewKind: 'is not anchored to the relation',
        flatView: buildFlatView(),
        flatViewFilters: [],
      },
      {
        viewKind: 'is inactive',
        flatView: buildFlatView({ isActive: false }),
        flatViewFilters: [ANCHOR_VIEW_FILTER],
      },
      {
        viewKind: 'is a regular TABLE view',
        flatView: buildFlatView({ type: ViewType.TABLE }),
        flatViewFilters: [ANCHOR_VIEW_FILTER],
      },
    ])(
      'refuses switching a CARD widget to TABLE when its stored view $viewKind',
      ({ flatView, flatViewFilters }) => {
        expect(() =>
          computeUpdate({
            flatWidget: buildFieldWidget({
              fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
              fieldDisplayMode: FieldDisplayMode.CARD,
              viewId: WIDGET_VIEW_ID,
            }),
            fieldDisplayMode: FieldDisplayMode.TABLE,
            flatViews: [flatView],
            flatViewFilters,
          }),
        ).toThrow('has no embedded view to show');
      },
    );

    it('refuses switching a CARD widget to TABLE when its stored view is private to another user', () => {
      expect(() =>
        switchCardWidgetWithPrivateViewToTable(OTHER_USER_WORKSPACE_ID),
      ).toThrow('has no embedded view to show');
    });

    it('switches a CARD widget back to TABLE when the caller created its private stored view', () => {
      expect(
        switchCardWidgetWithPrivateViewToTable(CALLER_USER_WORKSPACE_ID),
      ).toEqual({
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        viewId: WIDGET_VIEW_ID,
      });
    });

    it('refuses switching a CARD widget to TABLE when it stores no view', () => {
      expect(() =>
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
          }),
          fieldDisplayMode: FieldDisplayMode.TABLE,
        }),
      ).toThrow('has no embedded view to show');
    });

    it('keeps a TABLE widget on TABLE when its view is usable, even without an anchor', () => {
      expect(
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.TABLE,
            viewId: WIDGET_VIEW_ID,
          }),
          fieldDisplayMode: FieldDisplayMode.TABLE,
          flatViews: [buildFlatView({ type: ViewType.KANBAN_WIDGET })],
        }),
      ).toEqual({
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        viewId: WIDGET_VIEW_ID,
      });
    });

    it('refuses keeping a TABLE widget on TABLE when its view is missing', () => {
      expect(() =>
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.TABLE,
            viewId: MISSING_VIEW_ID,
          }),
          fieldDisplayMode: FieldDisplayMode.TABLE,
          flatViews: [buildFlatView()],
          flatViewFilters: [ANCHOR_VIEW_FILTER],
        }),
      ).toThrow('has no embedded view to show');
    });
  });

  describe('isUIEditable', () => {
    it('refuses isUIEditable on a widget that is neither a field nor a record table widget', () => {
      expect(() =>
        computeUpdate({ flatWidget: NOTES_WIDGET, isUIEditable: false }),
      ).toThrow('isUIEditable only applies to Related Records (FIELD)');
    });

    it('merges isUIEditable alone onto a field widget showing its embedded view', () => {
      expect(
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.TABLE,
            viewId: WIDGET_VIEW_ID,
          }),
          isUIEditable: false,
        }),
      ).toEqual({
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        viewId: WIDGET_VIEW_ID,
        isUIEditable: false,
      });
    });

    it('refuses isUIEditable on a field widget that is not shown as TABLE', () => {
      expect(() =>
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
          }),
          isUIEditable: false,
        }),
      ).toThrow(
        'isUIEditable only applies to a Related Records widget showing its embedded view',
      );
    });

    it('accepts isUIEditable when the same call switches the widget to TABLE', () => {
      expect(
        computeUpdate({
          flatWidget: buildFieldWidget({
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
            viewId: WIDGET_VIEW_ID,
          }),
          fieldDisplayMode: FieldDisplayMode.TABLE,
          isUIEditable: true,
          flatViews: [buildFlatView()],
          flatViewFilters: [ANCHOR_VIEW_FILTER],
        }),
      ).toMatchObject({
        fieldDisplayMode: FieldDisplayMode.TABLE,
        isUIEditable: true,
      });
    });

    it('merges isUIEditable onto a record table widget configuration', () => {
      expect(
        computeUpdate({ flatWidget: RECORD_TABLE_WIDGET, isUIEditable: true }),
      ).toEqual({
        configurationType: WidgetConfigurationType.RECORD_TABLE,
        viewId: WIDGET_VIEW_ID,
        isUIEditable: true,
      });
    });
  });
});
