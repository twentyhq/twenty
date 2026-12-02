import {
  FieldMetadataType,
  RelationType,
  WidgetType,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { fromPageLayoutWidgetConfigurationToUniversalConfiguration } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/from-page-layout-widget-configuration-to-universal-configuration.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type PageLayoutWidgetConfigurationTypeSettings } from 'src/engine/metadata-modules/page-layout-widget/types/page-layout-widget-configuration.type';
import { resolveWidgetViewId } from 'src/engine/metadata-modules/page-layout-widget/utils/resolve-widget-view-id.util';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { canPageLayoutWidgetHaveEmbeddedView } from 'src/engine/metadata-modules/page-layout/tools/utils/can-page-layout-widget-have-embedded-view.util';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const APPLICATION_ID = '20202020-0000-4000-8000-000000000002';
const COMPANY_OBJECT_ID = '20202020-0000-4000-8000-000000000003';
const OPPORTUNITY_OBJECT_ID = '20202020-0000-4000-8000-000000000004';
const WORKSPACE_MEMBER_OBJECT_ID = '20202020-0000-4000-8000-000000000005';
const TASK_OBJECT_ID = '20202020-0000-4000-8000-000000000006';
const TASK_TARGET_OBJECT_ID = '20202020-0000-4000-8000-000000000007';
const ATTACHMENT_OBJECT_ID = '20202020-0000-4000-8000-000000000008';
const COMPANY_OPPORTUNITIES_FIELD_ID = '20202020-0000-4000-8000-000000000011';
const COMPANY_ACCOUNT_OWNER_FIELD_ID = '20202020-0000-4000-8000-000000000012';
const COMPANY_NAME_FIELD_ID = '20202020-0000-4000-8000-000000000013';
const OPPORTUNITY_COMPANY_FIELD_ID = '20202020-0000-4000-8000-000000000014';
const WORKSPACE_MEMBER_ACCOUNT_OWNER_FOR_COMPANIES_FIELD_ID =
  '20202020-0000-4000-8000-000000000015';
const WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID =
  '20202020-0000-4000-8000-000000000016';
const MISSING_FIELD_ID = '20202020-0000-4000-8000-000000000017';
const TASK_TASK_TARGETS_FIELD_ID = '20202020-0000-4000-8000-000000000018';
const TASK_TARGET_TASK_FIELD_ID = '20202020-0000-4000-8000-000000000019';
const TASK_TARGET_TARGET_COMPANY_FIELD_ID =
  '20202020-0000-4000-8000-000000000020';
const ATTACHMENT_AUTHOR_FIELD_ID = '20202020-0000-4000-8000-000000000021';
const PAGE_LAYOUT_TAB_ID = '20202020-0000-4000-8000-000000000022';
const WIDGET_ID = '20202020-0000-4000-8000-000000000023';
const WIDGET_VIEW_ID = '20202020-0000-4000-8000-000000000031';
const TARGET_MORPH_ID = '20202020-0000-4000-8000-000000000032';
const CREATED_AT = '2026-11-01T00:00:00.000Z';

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
];

const workspaceMemberFlatFieldMetadatas = [
  getFlatFieldMetadataMock({
    id: WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID,
    universalIdentifier: WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID,
    objectMetadataId: WORKSPACE_MEMBER_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    name: 'authoredAttachments',
    relationTargetObjectMetadataId: ATTACHMENT_OBJECT_ID,
    relationTargetFieldMetadataId: ATTACHMENT_AUTHOR_FIELD_ID,
    settings: { relationType: RelationType.ONE_TO_MANY },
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

const FLAT_ENTITY_MAPS: PageLayoutWidgetViewToolMaps = {
  flatPageLayoutWidgetMaps: createEmptyFlatEntityMaps(),
  flatPageLayoutTabMaps: createEmptyFlatEntityMaps(),
  flatPageLayoutMaps: createEmptyFlatEntityMaps(),
  flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
  flatFieldMetadataMaps: [
    ...companyFlatFieldMetadatas,
    ...workspaceMemberFlatFieldMetadatas,
    ...taskFlatFieldMetadatas,
  ].reduce<FlatEntityMaps<FlatFieldMetadata>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  ),
  flatViewMaps: createEmptyFlatEntityMaps(),
  flatViewFieldMaps: createEmptyFlatEntityMaps(),
  flatViewFilterMaps: createEmptyFlatEntityMaps(),
  flatViewFilterGroupMaps: createEmptyFlatEntityMaps(),
  flatViewSortMaps: createEmptyFlatEntityMaps(),
};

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
  title: 'Related records',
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

const canHaveEmbeddedView = (flatWidget: FlatPageLayoutWidget) =>
  canPageLayoutWidgetHaveEmbeddedView({
    flatWidget,
    widgetViewIdResolution: resolveWidgetViewId(flatWidget),
    flatEntityMaps: FLAT_ENTITY_MAPS,
  });

describe('canPageLayoutWidgetHaveEmbeddedView', () => {
  it('returns false for a widget that is not a view widget', () => {
    expect(
      canHaveEmbeddedView(
        buildFlatWidget({
          type: WidgetType.NOTES,
          configuration: { configurationType: WidgetConfigurationType.NOTES },
        }),
      ),
    ).toBe(false);
  });

  it('returns false for a many-to-one relation widget shown inline', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.CARD,
        }),
      ),
    ).toBe(false);
  });

  it('returns true for a one-to-many relation widget shown inline', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.CARD,
        }),
      ),
    ).toBe(true);
  });

  it('returns false for a text field widget', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: COMPANY_NAME_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.EDITOR,
        }),
      ),
    ).toBe(false);
  });

  it('returns true for a nested relation widget without a view, although its many-to-one first hop has no table mode', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          nestedRelationFieldMetadataId:
            WORKSPACE_MEMBER_AUTHORED_ATTACHMENTS_FIELD_ID,
        }),
      ),
    ).toBe(true);
  });

  it('returns true when the field shown inline is missing from the maps, so the missing field gets a reason', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: MISSING_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.CARD,
        }),
      ),
    ).toBe(true);
  });

  it('returns true for a record table widget without a view', () => {
    expect(canHaveEmbeddedView(buildRecordTableWidget())).toBe(true);
  });

  it('returns true for a field widget in table mode without a view', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: COMPANY_OPPORTUNITIES_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        }),
      ),
    ).toBe(true);
  });

  it('returns false for a many-to-one relation widget in table mode without a view', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: COMPANY_ACCOUNT_OWNER_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        }),
      ),
    ).toBe(false);
  });

  it('returns false for a junction widget to a morph relation shown inline', () => {
    expect(
      canHaveEmbeddedView(
        buildFieldWidget({
          fieldMetadataId: TASK_TASK_TARGETS_FIELD_ID,
          fieldDisplayMode: FieldDisplayMode.CARD,
        }),
      ),
    ).toBe(false);
  });

  it('returns true for a view-backed widget, even when its view is not in the maps', () => {
    expect(canHaveEmbeddedView(buildRecordTableWidget(WIDGET_VIEW_ID))).toBe(
      true,
    );
  });
});
