import { isNull, isString } from '@sniptt/guards';
import { ViewCalendarLayout, ViewType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT } from 'src/engine/metadata-modules/page-layout/tools/constants/record-table-widget-view-type-by-layout.constant';
import { type UpdatePageLayoutWidgetViewInput } from 'src/engine/metadata-modules/page-layout/tools/types/update-page-layout-widget-view-input.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { buildInvalidViewDataException } from 'src/engine/metadata-modules/page-layout/tools/utils/build-invalid-view-data-exception.util';
import { formatFieldNameCandidates } from 'src/engine/metadata-modules/page-layout/tools/utils/format-field-name-candidates.util';
import { getEffectiveFlatFieldsOfObject } from 'src/engine/metadata-modules/page-layout/tools/utils/get-effective-flat-fields-of-object.util';
import { isWidgetCalendarField } from 'src/engine/metadata-modules/page-layout/tools/utils/is-widget-calendar-field.util';
import { isWidgetGroupByField } from 'src/engine/metadata-modules/page-layout/tools/utils/is-widget-group-by-field.util';
import { resolveWidgetViewFieldByNameOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-view-field-by-name-or-throw.util';
import { type UpsertViewWidgetViewSettingsInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-settings.input';

type WidgetViewSettingsSnapshot = Pick<
  WidgetViewSnapshot,
  'flatView' | 'flatObjectMetadata'
>;

type WidgetViewSettingsInput = Pick<
  UpdatePageLayoutWidgetViewInput,
  | 'layout'
  | 'mainGroupByFieldName'
  | 'shouldHideEmptyGroups'
  | 'calendarFieldName'
  | 'calendarLayout'
>;

const computeTargetGroupByFieldMetadataIdOrThrow = ({
  input,
  snapshot,
  flatFieldMetadataMaps,
  groupByCandidateNames,
}: {
  input: WidgetViewSettingsInput;
  snapshot: WidgetViewSettingsSnapshot;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  groupByCandidateNames: string[];
}): string | null => {
  const { mainGroupByFieldName } = input;

  if (isNull(mainGroupByFieldName)) {
    return null;
  }

  if (!isString(mainGroupByFieldName)) {
    return snapshot.flatView.mainGroupByFieldMetadataId ?? null;
  }

  const groupByField = resolveWidgetViewFieldByNameOrThrow({
    fieldName: mainGroupByFieldName,
    flatObjectMetadata: snapshot.flatObjectMetadata,
    flatFieldMetadataMaps,
    candidateFieldNames: groupByCandidateNames,
  });

  if (!isWidgetGroupByField(groupByField)) {
    throw buildInvalidViewDataException(
      `Field "${mainGroupByFieldName}" (${groupByField.type}) cannot group this widget: Group by needs an active SELECT field that is not a formula. Candidates: ${formatFieldNameCandidates(groupByCandidateNames)}.`,
    );
  }

  return groupByField.id;
};

const computeTargetCalendarFieldMetadataId = ({
  input,
  snapshot,
  flatFieldMetadataMaps,
  calendarCandidateFields,
}: {
  input: WidgetViewSettingsInput;
  snapshot: WidgetViewSettingsSnapshot;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  calendarCandidateFields: FlatFieldMetadata[];
}): string => {
  const calendarCandidateNames = calendarCandidateFields.map(
    (field) => field.name,
  );

  if (isDefined(input.calendarFieldName)) {
    const calendarField = resolveWidgetViewFieldByNameOrThrow({
      fieldName: input.calendarFieldName,
      flatObjectMetadata: snapshot.flatObjectMetadata,
      flatFieldMetadataMaps,
      candidateFieldNames: calendarCandidateNames,
    });

    if (!isWidgetCalendarField(calendarField)) {
      throw buildInvalidViewDataException(
        `Field "${input.calendarFieldName}" (${calendarField.type}) cannot place records on a calendar. Candidates: ${formatFieldNameCandidates(calendarCandidateNames)}.`,
      );
    }

    return calendarField.id;
  }

  const currentCalendarFieldMetadataId =
    snapshot.flatView.calendarFieldMetadataId;

  if (isDefined(currentCalendarFieldMetadataId)) {
    return currentCalendarFieldMetadataId;
  }

  const [onlyCandidate, ...otherCandidates] = calendarCandidateFields;

  if (!isDefined(onlyCandidate)) {
    throw buildInvalidViewDataException(
      `Calendar needs a DATE or DATE_TIME field on ${snapshot.flatObjectMetadata.nameSingular} and it has none.`,
    );
  }

  if (isNonEmptyArray(otherCandidates)) {
    throw buildInvalidViewDataException(
      `Calendar needs a date field. Pass calendarFieldName, one of: ${formatFieldNameCandidates(calendarCandidateNames)}.`,
    );
  }

  return onlyCandidate.id;
};

export const computeWidgetViewSettingsUpdate = ({
  input,
  snapshot,
  flatFieldMetadataMaps,
}: {
  input: WidgetViewSettingsInput;
  snapshot: WidgetViewSettingsSnapshot;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): UpsertViewWidgetViewSettingsInput => {
  const { flatView, flatObjectMetadata } = snapshot;
  const objectFields = getEffectiveFlatFieldsOfObject({
    flatObjectMetadata,
    flatFieldMetadataMaps,
  });
  const groupByCandidateFields = objectFields.filter(isWidgetGroupByField);
  const groupByCandidateNames = groupByCandidateFields.map(
    (field) => field.name,
  );

  const targetType = isDefined(input.layout)
    ? RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT[input.layout]
    : flatView.type;

  let targetGroupByFieldMetadataId = computeTargetGroupByFieldMetadataIdOrThrow(
    {
      input,
      snapshot,
      flatFieldMetadataMaps,
      groupByCandidateNames,
    },
  );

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
          `Kanban needs a group-by field. Pass mainGroupByFieldName, one of: ${formatFieldNameCandidates(groupByCandidateNames)}.`,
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

  const currentGroupByFieldMetadataId =
    flatView.mainGroupByFieldMetadataId ?? null;

  const calendarSettings: UpsertViewWidgetViewSettingsInput = {};

  if (isCalendarTarget) {
    const targetCalendarFieldMetadataId = computeTargetCalendarFieldMetadataId({
      input,
      snapshot,
      flatFieldMetadataMaps,
      calendarCandidateFields: objectFields.filter(isWidgetCalendarField),
    });
    const targetCalendarLayout =
      input.calendarLayout ??
      flatView.calendarLayout ??
      ViewCalendarLayout.MONTH;

    if (targetCalendarFieldMetadataId !== flatView.calendarFieldMetadataId) {
      calendarSettings.calendarFieldMetadataId = targetCalendarFieldMetadataId;

      if (isDefined(flatView.calendarEndFieldMetadataId)) {
        calendarSettings.calendarEndFieldMetadataId = null;
      }
    }

    if (targetCalendarLayout !== flatView.calendarLayout) {
      calendarSettings.calendarLayout = targetCalendarLayout;
    }
  }

  return {
    ...(targetType !== flatView.type && { type: targetType }),
    ...(targetGroupByFieldMetadataId !== currentGroupByFieldMetadataId && {
      mainGroupByFieldMetadataId: targetGroupByFieldMetadataId,
    }),
    ...(isDefined(input.shouldHideEmptyGroups) &&
      input.shouldHideEmptyGroups !== flatView.shouldHideEmptyGroups && {
        shouldHideEmptyGroups: input.shouldHideEmptyGroups,
      }),
    ...calendarSettings,
  };
};
