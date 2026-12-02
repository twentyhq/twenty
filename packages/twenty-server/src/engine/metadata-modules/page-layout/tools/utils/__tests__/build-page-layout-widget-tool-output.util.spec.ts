import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  AggregateOperations,
  FieldMetadataType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  RelationType,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewOpenRecordIn,
  ViewSortDirection,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FieldConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/field-configuration.dto';
import { type IframeConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/iframe-configuration.dto';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { resolveWidgetViewId } from 'src/engine/metadata-modules/page-layout-widget/utils/resolve-widget-view-id.util';
import {
  type PageLayoutWidgetViewToolContext,
  type WidgetViewState,
} from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { buildPageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-tool-output.util';

const WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
const APPLICATION_ID = '00000000-0000-4000-8000-000000000002';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER =
  '00000000-0000-4000-8000-000000000003';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '00000000-0000-4000-8000-000000000004';
const PAGE_LAYOUT_ID = '00000000-0000-4000-8000-000000000005';
const PAGE_LAYOUT_TAB_ID = '00000000-0000-4000-8000-000000000006';
const NOW = '2026-11-01T00:00:00.000Z';

const COMPANY_OBJECT_ID = '11111111-1111-4111-8111-111111111111';
const OPPORTUNITY_OBJECT_ID = '11111111-1111-4111-8111-111111111112';

const COMPANY_OPPORTUNITIES_FIELD_ID = '22222222-2222-4222-8222-222222222221';
const COMPANY_ACCOUNT_OWNER_FIELD_ID = '22222222-2222-4222-8222-222222222222';
const OPPORTUNITY_COMPANY_FIELD_ID = '22222222-2222-4222-8222-222222222223';
const OPPORTUNITY_NAME_FIELD_ID = '22222222-2222-4222-8222-222222222224';
const OPPORTUNITY_AMOUNT_FIELD_ID = '22222222-2222-4222-8222-222222222225';
const OPPORTUNITY_STAGE_FIELD_ID = '22222222-2222-4222-8222-222222222226';
const OPPORTUNITY_CLOSE_DATE_FIELD_ID = '22222222-2222-4222-8222-222222222227';

const WIDGET_VIEW_ID = '33333333-3333-4333-8333-333333333331';
const REGULAR_VIEW_ID = '33333333-3333-4333-8333-333333333332';

const NAME_VIEW_FIELD_ID = '44444444-4444-4444-8444-444444444441';
const AMOUNT_VIEW_FIELD_ID = '44444444-4444-4444-8444-444444444442';
const STAGE_VIEW_FIELD_ID = '44444444-4444-4444-8444-444444444443';
const CLOSE_DATE_VIEW_FIELD_ID = '44444444-4444-4444-8444-444444444444';
const COMPANY_OWNER_VIEW_FIELD_ID = '44444444-4444-4444-8444-444444444445';
const COMPANY_SCOPE_FILTER_ID = '44444444-4444-4444-8444-444444444446';

const AMOUNT_VIEW_FILTER_ID = '55555555-5555-4555-8555-555555555551';
const STAGE_VIEW_FILTER_ID = '55555555-5555-4555-8555-555555555552';
const NAME_VIEW_FILTER_ID = '55555555-5555-4555-8555-555555555553';
const ANCHOR_VIEW_FILTER_ID = '55555555-5555-4555-8555-555555555554';

const SECOND_VIEW_FILTER_GROUP_ID = '66666666-6666-4666-8666-666666666661';
const UNPOSITIONED_VIEW_FILTER_GROUP_ID =
  '66666666-6666-4666-8666-666666666662';
const FIRST_VIEW_FILTER_GROUP_ID = '66666666-6666-4666-8666-666666666663';

const NAME_VIEW_SORT_ID = '77777777-7777-4777-8777-777777777771';
const AMOUNT_VIEW_SORT_ID = '77777777-7777-4777-8777-777777777772';

const RELATED_OPPORTUNITIES_WIDGET_ID = '88888888-8888-4888-8888-888888888881';
const ACCOUNT_OWNER_WIDGET_ID = '88888888-8888-4888-8888-888888888882';
const MISSING_FIELD_WIDGET_ID = '88888888-8888-4888-8888-888888888884';
const MISSING_FIELD_ID = '88888888-8888-4888-8888-888888888885';
const WEBSITE_WIDGET_ID = '88888888-8888-4888-8888-888888888883';

const ANCHOR_VALUE = '{"isCurrentRecordSelected":true,"selectedRecordIds":[]}';

const buildFlatEntityMaps = <TFlatEntity extends SyncableFlatEntity>(
  flatEntities: TFlatEntity[],
) =>
  addAllFlatEntitiesToFlatEntityMaps({
    flatEntities,
    flatEntityMaps: createEmptyFlatEntityMaps(),
  });

const buildFlatField = ({
  id,
  objectMetadataId,
  name,
  label,
  type,
  applicationUniversalIdentifier = APPLICATION_ID,
  overrides = null,
}: Pick<
  FlatFieldMetadata,
  'id' | 'objectMetadataId' | 'name' | 'label' | 'type'
> &
  Partial<
    Pick<FlatFieldMetadata, 'applicationUniversalIdentifier' | 'overrides'>
  >) =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier: id,
    objectMetadataId,
    name,
    label,
    type,
    applicationUniversalIdentifier,
    overrides,
  });

const flatFields = [
  getFlatFieldMetadataMock({
    id: COMPANY_OPPORTUNITIES_FIELD_ID,
    universalIdentifier: COMPANY_OPPORTUNITIES_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'opportunities',
    label: 'Opportunities',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: OPPORTUNITY_OBJECT_ID,
    relationTargetFieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
    settings: { relationType: RelationType.ONE_TO_MANY },
  }),
  getFlatFieldMetadataMock({
    id: COMPANY_ACCOUNT_OWNER_FIELD_ID,
    universalIdentifier: COMPANY_ACCOUNT_OWNER_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'accountOwner',
    label: 'Account Owner',
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
  getFlatFieldMetadataMock({
    id: OPPORTUNITY_COMPANY_FIELD_ID,
    universalIdentifier: OPPORTUNITY_COMPANY_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'company',
    label: 'Company',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
    relationTargetFieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
  buildFlatField({
    id: OPPORTUNITY_NAME_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'name',
    label: 'Name',
    type: FieldMetadataType.TEXT,
  }),
  buildFlatField({
    id: OPPORTUNITY_AMOUNT_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'amount',
    label: 'Amount',
    type: FieldMetadataType.CURRENCY,
    applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    overrides: {
      [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
        label: 'Deal value',
      },
    },
  }),
  buildFlatField({
    id: OPPORTUNITY_STAGE_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'stage',
    label: 'Stage',
    type: FieldMetadataType.SELECT,
  }),
  buildFlatField({
    id: OPPORTUNITY_CLOSE_DATE_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'closeDate',
    label: 'Close date',
    type: FieldMetadataType.DATE_TIME,
    applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    overrides: {
      [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: { isActive: false },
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
  fieldIds: [COMPANY_OPPORTUNITIES_FIELD_ID, COMPANY_ACCOUNT_OWNER_FIELD_ID],
});

const opportunityFlatObjectMetadata = getFlatObjectMetadataMock({
  id: OPPORTUNITY_OBJECT_ID,
  universalIdentifier: OPPORTUNITY_OBJECT_ID,
  nameSingular: 'opportunity',
  namePlural: 'opportunities',
  labelSingular: 'Opportunity',
  labelPlural: 'Opportunities',
  fieldIds: [
    OPPORTUNITY_COMPANY_FIELD_ID,
    OPPORTUNITY_NAME_FIELD_ID,
    OPPORTUNITY_AMOUNT_FIELD_ID,
    OPPORTUNITY_STAGE_FIELD_ID,
    OPPORTUNITY_CLOSE_DATE_FIELD_ID,
  ],
  labelIdentifierFieldMetadataId: OPPORTUNITY_NAME_FIELD_ID,
});

const buildFlatView = ({
  id,
  name,
  type,
}: Pick<FlatView, 'id' | 'name' | 'type'>): FlatView => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  objectMetadataId: OPPORTUNITY_OBJECT_ID,
  name,
  icon: 'IconTargetArrow',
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
  isPrivate: false,
  isActive: true,
  isSystemSideEffect: false,
  createdByUserWorkspaceId: null,
  overrides: null,
  createdAt: NOW,
  updatedAt: NOW,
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
});

const widgetFlatView = buildFlatView({
  id: WIDGET_VIEW_ID,
  name: 'Opportunities',
  type: ViewType.TABLE_WIDGET,
});

const regularFlatView = buildFlatView({
  id: REGULAR_VIEW_ID,
  name: 'All Opportunities',
  type: ViewType.TABLE,
});

const buildFlatViewField = ({
  id,
  fieldMetadataId,
  position,
  label = null,
  ...columnSettings
}: Pick<FlatViewField, 'id' | 'fieldMetadataId' | 'position'> &
  Partial<
    Pick<
      FlatViewField,
      | 'label'
      | 'aggregateOperation'
      | 'relationTargetFieldMetadataId'
      | 'relationScope'
      | 'isCanonical'
    >
  >): FlatViewField => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  fieldMetadataId,
  fieldMetadataUniversalIdentifier: fieldMetadataId,
  viewId: WIDGET_VIEW_ID,
  viewUniversalIdentifier: WIDGET_VIEW_ID,
  viewFieldGroupId: null,
  viewFieldGroupUniversalIdentifier: null,
  isVisible: true,
  size: 180,
  position,
  aggregateOperation: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  relationScope: null,
  universalRelationScope: null,
  label,
  isActive: true,
  isSystemSideEffect: false,
  isCanonical: true,
  overrides: null,
  universalOverrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  ...columnSettings,
});

const buildFlatViewFilter = ({
  id,
  fieldMetadataId,
  value,
  positionInViewFilterGroup = null,
}: Pick<FlatViewFilter, 'id' | 'fieldMetadataId' | 'value'> &
  Partial<
    Pick<FlatViewFilter, 'positionInViewFilterGroup'>
  >): FlatViewFilter => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  viewId: WIDGET_VIEW_ID,
  viewUniversalIdentifier: WIDGET_VIEW_ID,
  fieldMetadataId,
  fieldMetadataUniversalIdentifier: fieldMetadataId,
  operand: ViewFilterOperand.IS,
  value,
  subFieldName: null,
  viewFilterGroupId: null,
  viewFilterGroupUniversalIdentifier: null,
  positionInViewFilterGroup,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
});

const buildFlatViewFilterGroup = ({
  id,
  positionInViewFilterGroup,
}: Pick<
  FlatViewFilterGroup,
  'id' | 'positionInViewFilterGroup'
>): FlatViewFilterGroup => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  viewId: WIDGET_VIEW_ID,
  viewUniversalIdentifier: WIDGET_VIEW_ID,
  logicalOperator: ViewFilterGroupLogicalOperator.AND,
  parentViewFilterGroupId: null,
  parentViewFilterGroupUniversalIdentifier: null,
  positionInViewFilterGroup,
  viewFilterIds: [],
  viewFilterUniversalIdentifiers: [],
  childViewFilterGroupIds: [],
  childViewFilterGroupUniversalIdentifiers: [],
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
});

const buildFlatViewSort = ({
  id,
  fieldMetadataId,
  direction,
}: Pick<
  FlatViewSort,
  'id' | 'fieldMetadataId' | 'direction'
>): FlatViewSort => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  fieldMetadataId,
  fieldMetadataUniversalIdentifier: fieldMetadataId,
  viewId: WIDGET_VIEW_ID,
  viewUniversalIdentifier: WIDGET_VIEW_ID,
  direction,
  subFieldName: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  createdAt: NOW,
  updatedAt: NOW,
});

const visibleWidgetViewState = {
  status: 'VISIBLE',
  snapshot: {
    flatView: widgetFlatView,
    flatObjectMetadata: opportunityFlatObjectMetadata,
    activeViewFields: [
      buildFlatViewField({
        id: NAME_VIEW_FIELD_ID,
        fieldMetadataId: OPPORTUNITY_NAME_FIELD_ID,
        position: 0,
      }),
      buildFlatViewField({
        id: AMOUNT_VIEW_FIELD_ID,
        fieldMetadataId: OPPORTUNITY_AMOUNT_FIELD_ID,
        position: 1,
      }),
      buildFlatViewField({
        id: STAGE_VIEW_FIELD_ID,
        fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
        position: 2,
        label: 'Pipeline stage',
      }),
      buildFlatViewField({
        id: CLOSE_DATE_VIEW_FIELD_ID,
        fieldMetadataId: OPPORTUNITY_CLOSE_DATE_FIELD_ID,
        position: 3,
      }),
    ],
    inactiveViewFields: [],
    viewFilters: [
      buildFlatViewFilter({
        id: STAGE_VIEW_FILTER_ID,
        fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
        value: '["WON"]',
        positionInViewFilterGroup: 1,
      }),
      buildFlatViewFilter({
        id: AMOUNT_VIEW_FILTER_ID,
        fieldMetadataId: OPPORTUNITY_AMOUNT_FIELD_ID,
        value: '1000',
      }),
      buildFlatViewFilter({
        id: ANCHOR_VIEW_FILTER_ID,
        fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
        value: ANCHOR_VALUE,
      }),
      buildFlatViewFilter({
        id: NAME_VIEW_FILTER_ID,
        fieldMetadataId: OPPORTUNITY_NAME_FIELD_ID,
        value: 'Acme',
        positionInViewFilterGroup: 0,
      }),
    ],
    viewFilterGroups: [
      buildFlatViewFilterGroup({
        id: UNPOSITIONED_VIEW_FILTER_GROUP_ID,
        positionInViewFilterGroup: null,
      }),
      buildFlatViewFilterGroup({
        id: SECOND_VIEW_FILTER_GROUP_ID,
        positionInViewFilterGroup: 1,
      }),
      buildFlatViewFilterGroup({
        id: FIRST_VIEW_FILTER_GROUP_ID,
        positionInViewFilterGroup: 0,
      }),
    ],
    viewSorts: [
      buildFlatViewSort({
        id: AMOUNT_VIEW_SORT_ID,
        fieldMetadataId: OPPORTUNITY_AMOUNT_FIELD_ID,
        direction: ViewSortDirection.DESC,
      }),
      buildFlatViewSort({
        id: NAME_VIEW_SORT_ID,
        fieldMetadataId: OPPORTUNITY_NAME_FIELD_ID,
        direction: ViewSortDirection.ASC,
      }),
    ],
  },
} satisfies WidgetViewState;

const flatEntityMaps: PageLayoutWidgetViewToolMaps = {
  flatPageLayoutWidgetMaps: createEmptyFlatEntityMaps(),
  flatPageLayoutTabMaps: createEmptyFlatEntityMaps(),
  flatPageLayoutMaps: createEmptyFlatEntityMaps(),
  flatObjectMetadataMaps: buildFlatEntityMaps([
    companyFlatObjectMetadata,
    opportunityFlatObjectMetadata,
  ]),
  flatFieldMetadataMaps: buildFlatEntityMaps(flatFields),
  flatViewMaps: buildFlatEntityMaps([widgetFlatView, regularFlatView]),
  flatViewFieldMaps: createEmptyFlatEntityMaps(),
  flatViewFilterMaps: createEmptyFlatEntityMaps(),
  flatViewFilterGroupMaps: createEmptyFlatEntityMaps(),
  flatViewSortMaps: createEmptyFlatEntityMaps(),
};

const buildFlatWidget = ({
  id,
  title,
  type,
  configuration,
}: Pick<FlatPageLayoutWidget, 'id' | 'title' | 'type'> & {
  configuration: FieldConfigurationDTO | IframeConfigurationDTO;
}): FlatPageLayoutWidget => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  pageLayoutTabId: PAGE_LAYOUT_TAB_ID,
  pageLayoutTabUniversalIdentifier: PAGE_LAYOUT_TAB_ID,
  title,
  type,
  objectMetadataId: COMPANY_OBJECT_ID,
  objectMetadataUniversalIdentifier: COMPANY_OBJECT_ID,
  position: { layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST, index: 0 },
  configuration,
  universalConfiguration: configuration,
  conditionalDisplay: null,
  conditionalAvailabilityExpression: null,
  conditionalAvailability: null,
  isActive: true,
  isSystemSideEffect: false,
  overrides: null,
  universalOverrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
});

const buildFieldWidget = ({
  id,
  title,
  configuration,
}: Pick<FlatPageLayoutWidget, 'id' | 'title'> & {
  configuration: FieldConfigurationDTO;
}) => buildFlatWidget({ id, title, type: WidgetType.FIELD, configuration });

const buildOutput = ({
  flatWidget,
  widgetViewState,
}: Pick<PageLayoutWidgetViewToolContext, 'flatWidget' | 'widgetViewState'>) =>
  buildPageLayoutWidgetToolOutput({
    flatWidget,
    pageLayout: {
      id: PAGE_LAYOUT_ID,
      type: PageLayoutType.RECORD_PAGE,
      flatObjectMetadata: companyFlatObjectMetadata,
    },
    widgetViewIdResolution: resolveWidgetViewId(flatWidget),
    widgetViewState,
    flatEntityMaps,
  });

const buildVisibleViewOutput = (
  activeViewFields: FlatViewField[] = visibleWidgetViewState.snapshot
    .activeViewFields,
) =>
  buildOutput({
    flatWidget: buildFieldWidget({
      id: RELATED_OPPORTUNITIES_WIDGET_ID,
      title: 'Opportunities',
      configuration: {
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        viewId: WIDGET_VIEW_ID,
      },
    }),
    widgetViewState: {
      ...visibleWidgetViewState,
      snapshot: { ...visibleWidgetViewState.snapshot, activeViewFields },
    },
  });

describe('buildPageLayoutWidgetToolOutput', () => {
  describe('with a visible widget view', () => {
    it('reports the overridden label of a standard field', () => {
      const { view } = buildVisibleViewOutput();

      expect(
        view?.fields.find(({ fieldName }) => fieldName === 'amount')?.label,
      ).toBe('Deal value');
    });

    it('leaves out a field made inactive through an override', () => {
      const { view } = buildVisibleViewOutput();

      expect(view?.fields.map(({ fieldName }) => fieldName)).toEqual([
        'name',
        'amount',
        'stage',
      ]);
    });

    it('reports column totals, and extra relation columns with their target field and scope', () => {
      const { view } = buildVisibleViewOutput([
        buildFlatViewField({
          id: AMOUNT_VIEW_FIELD_ID,
          fieldMetadataId: OPPORTUNITY_AMOUNT_FIELD_ID,
          position: 0,
          aggregateOperation: AggregateOperations.SUM,
        }),
        buildFlatViewField({
          id: COMPANY_OWNER_VIEW_FIELD_ID,
          fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
          position: 1,
          isCanonical: false,
          relationTargetFieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
          relationScope: {
            filters: [
              {
                id: COMPANY_SCOPE_FILTER_ID,
                fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
                operand: ViewFilterOperand.IS_NOT_EMPTY,
                value: '',
              },
            ],
            filterGroups: [],
            sorts: [
              {
                fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
                direction: ViewSortDirection.ASC,
              },
            ],
            limit: 1,
          },
        }),
      ]);

      expect(view?.fields).toEqual([
        expect.objectContaining({
          fieldName: 'amount',
          aggregateOperation: AggregateOperations.SUM,
          relationTargetFieldName: null,
          relationScope: null,
        }),
        {
          fieldName: 'company',
          label: 'Company',
          isVisible: true,
          size: 180,
          aggregateOperation: null,
          relationTargetFieldName: 'accountOwner',
          relationScope: {
            filters: [
              {
                id: COMPANY_SCOPE_FILTER_ID,
                fieldName: 'accountOwner',
                operand: ViewFilterOperand.IS_NOT_EMPTY,
                value: '',
                subFieldName: null,
                relationTargetFieldName: null,
                filterGroupId: null,
              },
            ],
            filterGroups: [],
            sorts: [
              {
                fieldName: 'accountOwner',
                direction: ViewSortDirection.ASC,
                subFieldName: null,
                relationTargetFieldName: null,
              },
            ],
            limit: 1,
            aggregateOperation: null,
          },
          extraColumnId: COMPANY_OWNER_VIEW_FIELD_ID,
        },
      ]);
      expect(view?.fields[0]).not.toHaveProperty('extraColumnId');
    });

    it('prefers the view field label over the field label', () => {
      const { view } = buildVisibleViewOutput();

      expect(
        view?.fields.find(({ fieldName }) => fieldName === 'stage')?.label,
      ).toBe('Pipeline stage');
    });

    it('keeps the anchor filter out of filters and reports the view as scoped to the current record', () => {
      const { view } = buildVisibleViewOutput();

      expect(view?.isScopedToCurrentRecord).toBe(true);
      expect(view?.filters.map(({ id }) => id)).not.toContain(
        ANCHOR_VIEW_FILTER_ID,
      );
    });

    it('orders filters by their position in the filter group, unpositioned ones last', () => {
      const { view } = buildVisibleViewOutput();

      expect(view?.filters.map(({ id }) => id)).toEqual([
        NAME_VIEW_FILTER_ID,
        STAGE_VIEW_FILTER_ID,
        AMOUNT_VIEW_FILTER_ID,
      ]);
    });

    it('orders filter groups by their position, unpositioned ones last', () => {
      const { view } = buildVisibleViewOutput();

      expect(view?.filterGroups.map(({ id }) => id)).toEqual([
        FIRST_VIEW_FILTER_GROUP_ID,
        SECOND_VIEW_FILTER_GROUP_ID,
        UNPOSITIONED_VIEW_FILTER_GROUP_ID,
      ]);
    });

    it('keeps sorts in snapshot order', () => {
      const { view } = buildVisibleViewOutput();

      expect(view?.sorts).toEqual([
        {
          fieldName: 'amount',
          direction: ViewSortDirection.DESC,
          subFieldName: null,
          relationTargetFieldName: null,
        },
        {
          fieldName: 'name',
          direction: ViewSortDirection.ASC,
          subFieldName: null,
          relationTargetFieldName: null,
        },
      ]);
    });

    it('leaves the view id out of the widget configuration', () => {
      const { widget } = buildVisibleViewOutput();

      expect(widget.configuration).toEqual({
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
        fieldDisplayMode: FieldDisplayMode.TABLE,
      });
      expect(widget.configuration).not.toHaveProperty('viewId');
    });

    it('gives no unavailable reason', () => {
      expect(buildVisibleViewOutput().viewUnavailableReason).toBeNull();
    });
  });

  describe('without a visible widget view', () => {
    it('gives no view and no reason for a many-to-one relation field widget in card mode', () => {
      const output = buildOutput({
        flatWidget: buildFieldWidget({
          id: ACCOUNT_OWNER_WIDGET_ID,
          title: 'Account Owner',
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
          },
        }),
        widgetViewState: undefined,
      });

      expect(output.view).toBeNull();
      expect(output.viewUnavailableReason).toBeNull();
    });

    it('says the field is gone for a field widget whose field is missing', () => {
      const output = buildOutput({
        flatWidget: buildFieldWidget({
          id: MISSING_FIELD_WIDGET_ID,
          title: 'Deleted field',
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            fieldMetadataId: MISSING_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.FIELD,
          },
        }),
        widgetViewState: undefined,
      });

      expect(output.view).toBeNull();
      expect(output.viewUnavailableReason).toContain(
        'The field shown by widget "Deleted field" no longer exists',
      );
    });

    it('gives no view and no reason for an iframe widget', () => {
      const output = buildOutput({
        flatWidget: buildFlatWidget({
          id: WEBSITE_WIDGET_ID,
          title: 'Website',
          type: WidgetType.IFRAME,
          configuration: {
            configurationType: WidgetConfigurationType.IFRAME,
            url: 'https://example.com',
          },
        }),
        widgetViewState: undefined,
      });

      expect(output.view).toBeNull();
      expect(output.viewUnavailableReason).toBeNull();
    });

    it('explains that a one-to-many relation field widget in card mode with no stored view has no embedded view yet', () => {
      const output = buildOutput({
        flatWidget: buildFieldWidget({
          id: RELATED_OPPORTUNITIES_WIDGET_ID,
          title: 'Opportunities',
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.CARD,
          },
        }),
        widgetViewState: undefined,
      });

      expect(output.view).toBeNull();
      expect(output.viewUnavailableReason).toContain(
        'Widget "Opportunities" has no embedded view yet',
      );
    });

    it('explains that a widget using a regular view is edited with upsert_complete_view', () => {
      const output = buildOutput({
        flatWidget: buildFieldWidget({
          id: RELATED_OPPORTUNITIES_WIDGET_ID,
          title: 'Opportunities',
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
            fieldDisplayMode: FieldDisplayMode.TABLE,
            viewId: REGULAR_VIEW_ID,
          },
        }),
        widgetViewState: {
          status: 'NOT_WIDGET_VIEW',
          flatView: regularFlatView,
        },
      });

      expect(output.view).toBeNull();
      expect(output.viewUnavailableReason).toContain(
        `uses view "All Opportunities" (id ${REGULAR_VIEW_ID}), a regular TABLE view`,
      );
    });
  });
});
