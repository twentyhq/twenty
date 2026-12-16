import { isUndefined } from '@sniptt/guards';
import isEqual from 'lodash.isequal';
import { isDefined } from 'twenty-shared/utils';

import { WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS } from 'src/engine/metadata-modules/view/tools/constants/widget-view-layouts-editable-input-keys.constant';
import { type SaveViewInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';
import { type ViewToolOutputService } from 'src/engine/metadata-modules/view/tools/services/view-tool-output.service';

type CurrentView = Awaited<
  ReturnType<ViewToolOutputService['toSaveViewShape']>
>;

type FieldEntry = {
  fieldName?: string;
  relationTargetFieldName?: string;
} & Record<string, unknown>;

const findCurrentEntry = ({
  entry,
  currentEntries,
}: {
  entry: FieldEntry;
  currentEntries: unknown;
}): FieldEntry | undefined =>
  Array.isArray(currentEntries)
    ? (currentEntries as FieldEntry[]).find(
        (currentEntry) =>
          isDefined(entry.fieldName) &&
          currentEntry.fieldName === entry.fieldName &&
          currentEntry.relationTargetFieldName ===
            entry.relationTargetFieldName,
      )
    : undefined;

// Values equal to the current view's are not changes, so a get_view result can be sent back
export const isSaveViewInputEditableWithLayouts = ({
  input,
  currentView,
}: {
  input: SaveViewInput;
  currentView: CurrentView;
}): boolean => {
  const currentValues: Record<string, unknown> = currentView;

  return Object.entries(input).every(([key, value]) => {
    if (isUndefined(value)) {
      return true;
    }

    if (!WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS.has(key)) {
      return isEqual(value, currentValues[key]);
    }

    const allowedEntryKeys = WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS.get(key);

    if (!isDefined(allowedEntryKeys)) {
      return true;
    }

    return (
      Array.isArray(value) &&
      (value as FieldEntry[]).every((entry) => {
        const currentEntry = findCurrentEntry({
          entry,
          currentEntries: currentValues[key],
        });

        return Object.entries(entry).every(
          ([entryKey, entryValue]) =>
            isUndefined(entryValue) ||
            allowedEntryKeys.has(entryKey) ||
            isEqual(entryValue, currentEntry?.[entryKey]),
        );
      })
    );
  });
};
