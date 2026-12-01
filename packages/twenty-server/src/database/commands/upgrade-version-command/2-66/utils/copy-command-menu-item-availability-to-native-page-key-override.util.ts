import { isPlainObject } from 'twenty-shared/utils';

const CORE_OBJECT_NAME_KEY = 'availabilityCoreObjectName';
const NATIVE_PAGE_KEY_KEY = 'availabilityNativePageKey';

const copyOverrideEntry = (
  entry: Record<string, unknown>,
): Record<string, unknown> => {
  if (!(CORE_OBJECT_NAME_KEY in entry)) {
    return entry;
  }

  return {
    ...entry,
    [NATIVE_PAGE_KEY_KEY]:
      entry[CORE_OBJECT_NAME_KEY] === 'workflow' ? 'workflows' : null,
  };
};

export const copyCommandMenuItemAvailabilityToNativePageKeyOverride = (
  overrides: Record<string, unknown> | null,
): Record<string, unknown> | null => {
  if (!isPlainObject(overrides)) {
    return overrides;
  }

  if (CORE_OBJECT_NAME_KEY in overrides) {
    return copyOverrideEntry(overrides);
  }

  return Object.fromEntries(
    Object.entries(overrides).map(([author, entry]) => [
      author,
      isPlainObject(entry) ? copyOverrideEntry(entry) : entry,
    ]),
  );
};
