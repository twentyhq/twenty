import { isPlainObject } from 'twenty-shared/utils';

const CORE_OBJECT_NAME_KEY = 'availabilityCoreObjectName';
const NATIVE_PAGE_KEY_KEY = 'availabilityNativePageKey';

const removeOverrideEntryKey = (
  entry: Record<string, unknown>,
): Record<string, unknown> => {
  const { [NATIVE_PAGE_KEY_KEY]: _nativePageKey, ...rest } = entry;

  return rest;
};

export const removeCommandMenuItemNativePageKeyOverride = (
  overrides: Record<string, unknown> | null,
): Record<string, unknown> | null => {
  if (!isPlainObject(overrides)) {
    return overrides;
  }

  if (CORE_OBJECT_NAME_KEY in overrides || NATIVE_PAGE_KEY_KEY in overrides) {
    return removeOverrideEntryKey(overrides);
  }

  return Object.fromEntries(
    Object.entries(overrides).map(([author, entry]) => [
      author,
      isPlainObject(entry) ? removeOverrideEntryKey(entry) : entry,
    ]),
  );
};
