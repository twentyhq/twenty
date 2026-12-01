import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  FieldMetadataType,
  ViewCalendarLayout,
  ViewOpenRecordIn,
  ViewType,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { computeWidgetViewSettingsUpdate } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-settings-update.util';

type WidgetViewSettingsInput = Parameters<
  typeof computeWidgetViewSettingsUpdate
>[0]['input'];

const OWNER_APPLICATION_UNIVERSAL_IDENTIFIER =
  'owner-application-universal-identifier';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  'workspace-custom-application-universal-identifier';
const OPPORTUNITY_OBJECT_ID = 'opportunity-object-id';
const COMPANY_OBJECT_ID = 'company-object-id';

const buildField = (
  field: Pick<FlatFieldMetadata, 'name' | 'type'> & Partial<FlatFieldMetadata>,
) =>
  getFlatFieldMetadataMock({
    id: `${field.name}-id`,
    universalIdentifier: `${field.name}-universal-identifier`,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    applicationUniversalIdentifier: OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
    ...field,
  });

const STAGE_FIELD = buildField({
  name: 'stage',
  type: FieldMetadataType.SELECT,
});
const PRIORITY_FIELD = buildField({
  name: 'priority',
  type: FieldMetadataType.SELECT,
});
const FORECAST_STAGE_FIELD = buildField({
  name: 'forecastStage',
  type: FieldMetadataType.SELECT,
  formula: { expression: 'stage' },
});
const NAME_FIELD = buildField({
  name: 'name',
  type: FieldMetadataType.TEXT,
});
const CLOSE_DATE_FIELD = buildField({
  name: 'closeDate',
  type: FieldMetadataType.DATE_TIME,
});
const SIGNED_AT_FIELD = buildField({
  name: 'signedAt',
  type: FieldMetadataType.DATE,
});
const LEGACY_STAGE_FIELD = buildField({
  name: 'legacyStage',
  type: FieldMetadataType.SELECT,
  isActive: false,
});
const REGION_FIELD = buildField({
  name: 'region',
  type: FieldMetadataType.SELECT,
  overrides: {
    [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: { isActive: false },
  },
});
const LOST_AT_FIELD = buildField({
  name: 'lostAt',
  type: FieldMetadataType.DATE_TIME,
  overrides: {
    [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: { isActive: false },
  },
});
const PIPELINE_FIELD = buildField({
  name: 'pipeline',
  type: FieldMetadataType.SELECT,
  isActive: false,
  overrides: {
    [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: { isActive: true },
  },
});
const INDUSTRY_FIELD = buildField({
  name: 'industry',
  type: FieldMetadataType.SELECT,
  objectMetadataId: COMPANY_OBJECT_ID,
});
const FOUNDED_AT_FIELD = buildField({
  name: 'foundedAt',
  type: FieldMetadataType.DATE,
  objectMetadataId: COMPANY_OBJECT_ID,
});

const DEFAULT_OPPORTUNITY_FIELDS = [
  STAGE_FIELD,
  FORECAST_STAGE_FIELD,
  NAME_FIELD,
  CLOSE_DATE_FIELD,
  LEGACY_STAGE_FIELD,
  REGION_FIELD,
  LOST_AT_FIELD,
];

const COMPANY_FIELDS = [INDUSTRY_FIELD, FOUNDED_AT_FIELD];

const buildFlatView = (overrides: Partial<FlatView> = {}): FlatView => ({
  id: 'widget-view-id',
  universalIdentifier: 'widget-view-universal-identifier',
  workspaceId: 'workspace-id',
  applicationId: 'owner-application-id',
  applicationUniversalIdentifier: OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
  objectMetadataId: OPPORTUNITY_OBJECT_ID,
  name: 'Opportunities',
  icon: 'IconTargetArrow',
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
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:00.000Z',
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
  objectMetadataUniversalIdentifier: 'opportunity-universal-identifier',
  kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
  calendarFieldMetadataUniversalIdentifier: null,
  calendarEndFieldMetadataUniversalIdentifier: null,
  listPinnedFieldMetadataUniversalIdentifier: null,
  mainGroupByFieldMetadataUniversalIdentifier: null,
  universalOverrides: null,
  ...overrides,
});

const buildFlatFieldMetadataMaps = (
  flatFieldMetadatas: FlatFieldMetadata[],
): FlatEntityMaps<FlatFieldMetadata> =>
  flatFieldMetadatas.reduce<FlatEntityMaps<FlatFieldMetadata>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

const computeUpdate = ({
  input,
  flatView,
  opportunityFields = DEFAULT_OPPORTUNITY_FIELDS,
}: {
  input: WidgetViewSettingsInput;
  flatView?: Partial<FlatView>;
  opportunityFields?: FlatFieldMetadata[];
}) =>
  computeWidgetViewSettingsUpdate({
    input,
    snapshot: {
      flatView: buildFlatView(flatView),
      flatObjectMetadata: getFlatObjectMetadataMock({
        id: OPPORTUNITY_OBJECT_ID,
        universalIdentifier: 'opportunity-universal-identifier',
        nameSingular: 'opportunity',
        namePlural: 'opportunities',
        fieldIds: opportunityFields.map(({ id }) => id),
      }),
      activeViewFields: [],
      inactiveViewFields: [],
      viewFilters: [],
      viewFilterGroups: [],
      viewSorts: [],
    },
    flatFieldMetadataMaps: buildFlatFieldMetadataMaps([
      ...opportunityFields,
      ...COMPANY_FIELDS,
    ]),
  });

describe('computeWidgetViewSettingsUpdate', () => {
  describe('layout', () => {
    it('sends only the type when switching KANBAN to LIST, so the group-by stays', () => {
      expect(
        computeUpdate({
          flatView: {
            type: ViewType.KANBAN_WIDGET,
            mainGroupByFieldMetadataId: STAGE_FIELD.id,
            shouldHideEmptyGroups: true,
          },
          input: { layout: 'LIST' },
        }),
      ).toEqual({ type: ViewType.LIST_WIDGET });
    });

    it('keeps the existing group-by when switching LIST to KANBAN', () => {
      expect(
        computeUpdate({
          opportunityFields: [...DEFAULT_OPPORTUNITY_FIELDS, PRIORITY_FIELD],
          flatView: {
            type: ViewType.LIST_WIDGET,
            mainGroupByFieldMetadataId: PRIORITY_FIELD.id,
          },
          input: { layout: 'KANBAN' },
        }),
      ).toEqual({ type: ViewType.KANBAN_WIDGET });
    });

    it('defaults a KANBAN target to the only eligible SELECT field, skipping formula and inactive ones', () => {
      expect(computeUpdate({ input: { layout: 'KANBAN' } })).toEqual({
        type: ViewType.KANBAN_WIDGET,
        mainGroupByFieldMetadataId: STAGE_FIELD.id,
      });
    });

    it('asks for mainGroupByFieldName when several SELECT fields could group a KANBAN target', () => {
      expect(() =>
        computeUpdate({
          opportunityFields: [...DEFAULT_OPPORTUNITY_FIELDS, PRIORITY_FIELD],
          input: { layout: 'KANBAN' },
        }),
      ).toThrow(
        'Kanban needs a group-by field. Pass mainGroupByFieldName, one of: stage, priority.',
      );
    });

    it('refuses a KANBAN target when the view object has no eligible SELECT field', () => {
      expect(() =>
        computeUpdate({
          opportunityFields: [
            FORECAST_STAGE_FIELD,
            NAME_FIELD,
            CLOSE_DATE_FIELD,
            LEGACY_STAGE_FIELD,
            REGION_FIELD,
          ],
          input: { layout: 'KANBAN' },
        }),
      ).toThrow('Kanban needs a SELECT field on opportunity and it has none');
    });

    it('refuses to clear the group-by while the layout stays KANBAN', () => {
      expect(() =>
        computeUpdate({
          flatView: {
            type: ViewType.KANBAN_WIDGET,
            mainGroupByFieldMetadataId: STAGE_FIELD.id,
          },
          input: { mainGroupByFieldName: null },
        }),
      ).toThrow(
        'mainGroupByFieldName cannot be null while the layout is KANBAN',
      );
    });

    it('clears the group-by when the same call switches KANBAN to TABLE', () => {
      expect(
        computeUpdate({
          flatView: {
            type: ViewType.KANBAN_WIDGET,
            mainGroupByFieldMetadataId: STAGE_FIELD.id,
          },
          input: { layout: 'TABLE', mainGroupByFieldName: null },
        }),
      ).toEqual({
        type: ViewType.TABLE_WIDGET,
        mainGroupByFieldMetadataId: null,
      });
    });
  });

  describe('group by field', () => {
    it.each<{ fieldName: string; message: string }>([
      {
        fieldName: 'forecastStage',
        message:
          'Field "forecastStage" (SELECT) cannot group this widget: Group by needs an active SELECT field that is not a formula. Candidates: stage.',
      },
      {
        fieldName: 'name',
        message:
          'Field "name" (TEXT) cannot group this widget: Group by needs an active SELECT field that is not a formula. Candidates: stage.',
      },
    ])(
      'refuses to group by $fieldName and lists the candidates',
      ({ fieldName, message }) => {
        expect(() =>
          computeUpdate({ input: { mainGroupByFieldName: fieldName } }),
        ).toThrow(message);
      },
    );

    it('lists no candidates when the view object has no eligible SELECT field', () => {
      expect(() =>
        computeUpdate({
          opportunityFields: [NAME_FIELD, CLOSE_DATE_FIELD],
          input: { mainGroupByFieldName: 'name' },
        }),
      ).toThrow(
        'Field "name" (TEXT) cannot group this widget: Group by needs an active SELECT field that is not a formula. Candidates: none.',
      );
    });

    it('resolves the group-by name against the view object, not the record page object', () => {
      expect(() =>
        computeUpdate({ input: { mainGroupByFieldName: 'industry' } }),
      ).toThrow('Field "industry" not found on opportunity');
    });

    it('refuses an inactive field', () => {
      expect(() =>
        computeUpdate({ input: { mainGroupByFieldName: 'legacyStage' } }),
      ).toThrow('Field "legacyStage" is inactive on opportunity');
    });

    it('refuses a field an override deactivates although its stored isActive is true', () => {
      expect(() =>
        computeUpdate({ input: { mainGroupByFieldName: 'region' } }),
      ).toThrow('Field "region" is inactive on opportunity');
    });

    it('accepts a field an override reactivates although its stored isActive is false', () => {
      expect(
        computeUpdate({
          opportunityFields: [...DEFAULT_OPPORTUNITY_FIELDS, PIPELINE_FIELD],
          input: { mainGroupByFieldName: 'pipeline' },
        }),
      ).toEqual({ mainGroupByFieldMetadataId: PIPELINE_FIELD.id });
    });
  });

  describe('calendar', () => {
    it('refuses a group-by field on the CALENDAR layout', () => {
      expect(() =>
        computeUpdate({
          input: { layout: 'CALENDAR', mainGroupByFieldName: 'stage' },
        }),
      ).toThrow('Group by is not available on the Calendar layout.');
    });

    it('defaults a CALENDAR target to MONTH and the only active date field', () => {
      expect(computeUpdate({ input: { layout: 'CALENDAR' } })).toEqual({
        type: ViewType.CALENDAR_WIDGET,
        calendarFieldMetadataId: CLOSE_DATE_FIELD.id,
        calendarLayout: ViewCalendarLayout.MONTH,
      });
    });

    it('asks for calendarFieldName when several date fields could place records', () => {
      expect(() =>
        computeUpdate({
          opportunityFields: [...DEFAULT_OPPORTUNITY_FIELDS, SIGNED_AT_FIELD],
          input: { layout: 'CALENDAR' },
        }),
      ).toThrow(
        'Calendar needs a date field. Pass calendarFieldName, one of: closeDate, signedAt.',
      );
    });

    it('refuses a CALENDAR target when the view object has no date field', () => {
      expect(() =>
        computeUpdate({
          opportunityFields: [STAGE_FIELD, NAME_FIELD, LOST_AT_FIELD],
          input: { layout: 'CALENDAR' },
        }),
      ).toThrow(
        'Calendar needs a DATE or DATE_TIME field on opportunity and it has none.',
      );
    });

    it('refuses a calendar field that is not a date and lists the candidates', () => {
      expect(() =>
        computeUpdate({
          input: { layout: 'CALENDAR', calendarFieldName: 'name' },
        }),
      ).toThrow(
        'Field "name" (TEXT) cannot place records on a calendar. Candidates: closeDate.',
      );
    });

    it('resolves the calendar field name against the view object, not the record page object', () => {
      expect(() =>
        computeUpdate({
          input: { layout: 'CALENDAR', calendarFieldName: 'foundedAt' },
        }),
      ).toThrow('Field "foundedAt" not found on opportunity');
    });

    it('clears the calendar end field when the calendar field changes', () => {
      expect(
        computeUpdate({
          opportunityFields: [...DEFAULT_OPPORTUNITY_FIELDS, SIGNED_AT_FIELD],
          flatView: {
            type: ViewType.CALENDAR_WIDGET,
            calendarFieldMetadataId: CLOSE_DATE_FIELD.id,
            calendarEndFieldMetadataId: SIGNED_AT_FIELD.id,
            calendarLayout: ViewCalendarLayout.WEEK,
          },
          input: { calendarFieldName: 'signedAt' },
        }),
      ).toEqual({
        calendarFieldMetadataId: SIGNED_AT_FIELD.id,
        calendarEndFieldMetadataId: null,
      });
    });

    it('leaves the calendar end field out when none was set', () => {
      expect(
        computeUpdate({
          opportunityFields: [...DEFAULT_OPPORTUNITY_FIELDS, SIGNED_AT_FIELD],
          flatView: {
            type: ViewType.CALENDAR_WIDGET,
            calendarFieldMetadataId: CLOSE_DATE_FIELD.id,
            calendarLayout: ViewCalendarLayout.WEEK,
          },
          input: { calendarFieldName: 'signedAt' },
        }),
      ).toEqual({ calendarFieldMetadataId: SIGNED_AT_FIELD.id });
    });

    it('keeps the current calendar field when only the calendar layout changes', () => {
      expect(
        computeUpdate({
          opportunityFields: [...DEFAULT_OPPORTUNITY_FIELDS, SIGNED_AT_FIELD],
          flatView: {
            type: ViewType.CALENDAR_WIDGET,
            calendarFieldMetadataId: CLOSE_DATE_FIELD.id,
            calendarLayout: ViewCalendarLayout.WEEK,
          },
          input: { calendarLayout: ViewCalendarLayout.DAY },
        }),
      ).toEqual({ calendarLayout: ViewCalendarLayout.DAY });
    });

    it.each<{
      title: string;
      flatView: Partial<FlatView>;
      input: WidgetViewSettingsInput;
    }>([
      {
        title: 'calendarFieldName on a TABLE view',
        flatView: { type: ViewType.TABLE_WIDGET },
        input: { calendarFieldName: 'closeDate' },
      },
      {
        title: 'calendarLayout while switching a CALENDAR view to KANBAN',
        flatView: {
          type: ViewType.CALENDAR_WIDGET,
          calendarFieldMetadataId: CLOSE_DATE_FIELD.id,
          calendarLayout: ViewCalendarLayout.MONTH,
        },
        input: { layout: 'KANBAN', calendarLayout: ViewCalendarLayout.WEEK },
      },
    ])('refuses $title', ({ flatView, input }) => {
      expect(() => computeUpdate({ flatView, input })).toThrow(
        'calendarFieldName and calendarLayout only apply to the CALENDAR layout.',
      );
    });
  });

  describe('hide empty groups', () => {
    it('refuses shouldHideEmptyGroups on a view without a group-by', () => {
      expect(() =>
        computeUpdate({ input: { shouldHideEmptyGroups: true } }),
      ).toThrow('shouldHideEmptyGroups needs a group-by field');
    });

    it('refuses shouldHideEmptyGroups when the same call clears the group-by', () => {
      expect(() =>
        computeUpdate({
          flatView: {
            type: ViewType.LIST_WIDGET,
            mainGroupByFieldMetadataId: STAGE_FIELD.id,
          },
          input: { mainGroupByFieldName: null, shouldHideEmptyGroups: true },
        }),
      ).toThrow('shouldHideEmptyGroups needs a group-by field');
    });

    it('sets shouldHideEmptyGroups together with a new group-by', () => {
      expect(
        computeUpdate({
          input: { mainGroupByFieldName: 'stage', shouldHideEmptyGroups: true },
        }),
      ).toEqual({
        mainGroupByFieldMetadataId: STAGE_FIELD.id,
        shouldHideEmptyGroups: true,
      });
    });
  });

  describe('unchanged settings', () => {
    it('returns an empty update when the grouped settings already match', () => {
      expect(
        computeUpdate({
          flatView: {
            type: ViewType.KANBAN_WIDGET,
            mainGroupByFieldMetadataId: STAGE_FIELD.id,
            shouldHideEmptyGroups: true,
          },
          input: {
            layout: 'KANBAN',
            mainGroupByFieldName: 'stage',
            shouldHideEmptyGroups: true,
          },
        }),
      ).toEqual({});
    });

    it('returns an empty update when the calendar settings already match', () => {
      expect(
        computeUpdate({
          flatView: {
            type: ViewType.CALENDAR_WIDGET,
            calendarFieldMetadataId: CLOSE_DATE_FIELD.id,
            calendarLayout: ViewCalendarLayout.MONTH,
          },
          input: {
            layout: 'CALENDAR',
            calendarFieldName: 'closeDate',
            calendarLayout: ViewCalendarLayout.MONTH,
          },
        }),
      ).toEqual({});
    });
  });
});
