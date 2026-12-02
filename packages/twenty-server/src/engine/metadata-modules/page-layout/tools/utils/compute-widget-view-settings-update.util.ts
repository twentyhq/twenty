import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { isNull, isString } from '@sniptt/guards';
import { ViewCalendarLayout, ViewType } from 'twenty-shared/types';
import {
  isFieldMetadataItemAvailableAsCalendarField,
  isFieldMetadataItemAvailableAsWidgetGroupByField,
  RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type UpdatePageLayoutWidgetViewInput } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';
import { type WidgetView } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { buildInvalidViewDataException } from 'src/engine/metadata-modules/page-layout/tools/utils/build-invalid-view-data-exception.util';
import { resolveWidgetViewFieldByNameOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-view-field-by-name-or-throw.util';
import { type UpsertViewWidgetViewSettingsInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-settings.input';

type WidgetViewSettings = Pick<
  WidgetView,
  | 'objectMetadata'
  | 'type'
  | 'mainGroupByFieldMetadataId'
  | 'calendarFieldMetadataId'
  | 'calendarLayout'
  | 'calendarEndFieldMetadataId'
  | 'shouldHideEmptyGroups'
>;

type WidgetViewSettingsInput = Pick<
  UpdatePageLayoutWidgetViewInput,
  | 'layout'
  | 'mainGroupByFieldName'
  | 'shouldHideEmptyGroups'
  | 'calendarFieldName'
  | 'calendarLayout'
>;

export const computeWidgetViewSettingsUpdate = ({
  input,
  view,
  flatFieldMetadataMaps,
}: {
  input: WidgetViewSettingsInput;
  view: WidgetViewSettings;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): UpsertViewWidgetViewSettingsInput => {
  const { objectMetadata: flatObjectMetadata } = view;
  const objectFields = getFlatFieldsFromFlatObjectMetadata(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  ).map((flatEntity) =>
    resolveEffectiveFlatEntity({ metadataName: 'fieldMetadata', flatEntity }),
  );
  const groupByCandidateFields = objectFields.filter(
    isFieldMetadataItemAvailableAsWidgetGroupByField,
  );
  const groupByCandidateNames =
    groupByCandidateFields.map((field) => field.name).join(', ') || 'none';

  const targetType = isDefined(input.layout)
    ? RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT[input.layout]
    : view.type;

  let targetGroupByFieldMetadataId = view.mainGroupByFieldMetadataId ?? null;
  if (isNull(input.mainGroupByFieldName)) {
    targetGroupByFieldMetadataId = null;
  } else if (isDefined(input.mainGroupByFieldName)) {
    const field = resolveWidgetViewFieldByNameOrThrow({
      fieldName: input.mainGroupByFieldName,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    });
    if (!isFieldMetadataItemAvailableAsWidgetGroupByField(field)) {
      throw buildInvalidViewDataException(
        `Field "${field.name}" (${field.type}) cannot group this widget: Group by needs an active SELECT field that is not a formula. Candidates: ${groupByCandidateNames}.`,
      );
    }
    targetGroupByFieldMetadataId = field.id;
  }

  if (targetType === ViewType.KANBAN_WIDGET) {
    if (isNull(input.mainGroupByFieldName)) {
      throw buildInvalidViewDataException(
        'Kanban needs a group-by field, so mainGroupByFieldName cannot be null while the layout is KANBAN. Pass layout TABLE or LIST in the same call to remove grouping.',
      );
    }

    if (!isDefined(targetGroupByFieldMetadataId)) {
      const [onlyCandidate, ...otherCandidates] = groupByCandidateFields;

      if (!isDefined(onlyCandidate)) {
        throw buildInvalidViewDataException(
          `Kanban needs a SELECT field on ${flatObjectMetadata.nameSingular} and it has none. Use TABLE or LIST.`,
        );
      }

      if (isNonEmptyArray(otherCandidates)) {
        throw buildInvalidViewDataException(
          `Kanban needs a group-by field. Pass mainGroupByFieldName, one of: ${groupByCandidateNames}.`,
        );
      }

      targetGroupByFieldMetadataId = onlyCandidate.id;
    }
  }

  const isCalendarTarget = targetType === ViewType.CALENDAR_WIDGET;

  if (isCalendarTarget && isString(input.mainGroupByFieldName)) {
    throw buildInvalidViewDataException(
      'Group by is not available on the Calendar layout.',
    );
  }

  if (
    !isCalendarTarget &&
    (isDefined(input.calendarFieldName) || isDefined(input.calendarLayout))
  ) {
    throw buildInvalidViewDataException(
      'calendarFieldName and calendarLayout only apply to the CALENDAR layout.',
    );
  }

  if (input.shouldHideEmptyGroups && !isDefined(targetGroupByFieldMetadataId)) {
    throw buildInvalidViewDataException(
      'shouldHideEmptyGroups needs a group-by field. Pass mainGroupByFieldName too.',
    );
  }

  const currentGroupByFieldMetadataId = view.mainGroupByFieldMetadataId ?? null;

  const calendarSettings: UpsertViewWidgetViewSettingsInput = {};

  if (isCalendarTarget) {
    const calendarFields = objectFields.filter(
      isFieldMetadataItemAvailableAsCalendarField,
    );
    const candidateNames =
      calendarFields.map(({ name }) => name).join(', ') || 'none';
    let targetCalendarFieldMetadataId = view.calendarFieldMetadataId;
    if (isDefined(input.calendarFieldName)) {
      const field = resolveWidgetViewFieldByNameOrThrow({
        fieldName: input.calendarFieldName,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      });
      if (!isFieldMetadataItemAvailableAsCalendarField(field)) {
        throw buildInvalidViewDataException(
          `Field "${field.name}" (${field.type}) cannot place records on a calendar. Candidates: ${candidateNames}.`,
        );
      }
      targetCalendarFieldMetadataId = field.id;
    } else if (!isDefined(targetCalendarFieldMetadataId)) {
      if (calendarFields.length === 0) {
        throw buildInvalidViewDataException(
          `Calendar needs a DATE or DATE_TIME field on ${flatObjectMetadata.nameSingular} and it has none.`,
        );
      }
      if (calendarFields.length > 1) {
        throw buildInvalidViewDataException(
          `Calendar needs a date field. Pass calendarFieldName, one of: ${candidateNames}.`,
        );
      }
      targetCalendarFieldMetadataId = calendarFields[0].id;
    }
    const targetCalendarLayout =
      input.calendarLayout ?? view.calendarLayout ?? ViewCalendarLayout.MONTH;

    if (targetCalendarFieldMetadataId !== view.calendarFieldMetadataId) {
      calendarSettings.calendarFieldMetadataId = targetCalendarFieldMetadataId;

      if (isDefined(view.calendarEndFieldMetadataId)) {
        calendarSettings.calendarEndFieldMetadataId = null;
      }
    }

    if (targetCalendarLayout !== view.calendarLayout) {
      calendarSettings.calendarLayout = targetCalendarLayout;
    }
  }

  return {
    ...(targetType !== view.type && { type: targetType }),
    ...(targetGroupByFieldMetadataId !== currentGroupByFieldMetadataId && {
      mainGroupByFieldMetadataId: targetGroupByFieldMetadataId,
    }),
    ...(isDefined(input.shouldHideEmptyGroups) &&
      input.shouldHideEmptyGroups !== view.shouldHideEmptyGroups && {
        shouldHideEmptyGroups: input.shouldHideEmptyGroups,
      }),
    ...calendarSettings,
  };
};
