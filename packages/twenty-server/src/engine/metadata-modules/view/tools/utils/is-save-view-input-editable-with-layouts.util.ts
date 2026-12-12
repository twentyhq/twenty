import { isUndefined } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS } from 'src/engine/metadata-modules/view/tools/constants/widget-view-layouts-editable-input-keys.constant';
import { type SaveViewInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';

const hasOnlyAllowedKeys = ({
  entry,
  allowedKeys,
}: {
  entry: object;
  allowedKeys: ReadonlySet<string>;
}): boolean =>
  Object.entries(entry).every(
    ([key, value]) => isUndefined(value) || allowedKeys.has(key),
  );

export const isSaveViewInputEditableWithLayouts = (
  input: SaveViewInput,
): boolean =>
  Object.entries(input).every(([key, value]) => {
    if (isUndefined(value)) {
      return true;
    }

    if (!WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS.has(key)) {
      return false;
    }

    const allowedEntryKeys = WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS.get(key);

    return (
      !isDefined(allowedEntryKeys) ||
      (Array.isArray(value) &&
        value.every((entry) =>
          hasOnlyAllowedKeys({ entry, allowedKeys: allowedEntryKeys }),
        ))
    );
  });
