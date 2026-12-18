import { isNull, isUndefined } from '@sniptt/guards';
import isEqual from 'lodash.isequal';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS } from 'src/engine/metadata-modules/view/tools/constants/widget-view-layouts-editable-input-keys.constant';
import { type SaveViewInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';
import { type ViewToolOutputService } from 'src/engine/metadata-modules/view/tools/services/view-tool-output.service';

type CurrentView = Awaited<
  ReturnType<ViewToolOutputService['toSaveViewShape']>
>;

type Entry = Record<string, unknown>;

const isEntryList = (value: unknown): value is Entry[] =>
  Array.isArray(value) && value.every(isPlainObject);

const findCurrentEntry = ({
  entry,
  currentEntries,
}: {
  entry: Entry;
  currentEntries: unknown;
}): Entry | undefined =>
  isEntryList(currentEntries) && isDefined(entry.fieldName)
    ? currentEntries.find(
        (currentEntry) =>
          currentEntry.fieldName === entry.fieldName &&
          currentEntry.relationTargetFieldName ===
            entry.relationTargetFieldName,
      )
    : undefined;

// So a get_view result can be sent back with only layout settings changed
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

    if (isNull(allowedEntryKeys)) {
      return true;
    }

    return (
      isDefined(allowedEntryKeys) &&
      isEntryList(value) &&
      value.every((entry) => {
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
