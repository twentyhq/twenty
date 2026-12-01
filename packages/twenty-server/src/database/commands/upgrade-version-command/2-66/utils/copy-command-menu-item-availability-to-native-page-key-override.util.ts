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

// Overrides are either one legacy flat entry or one entry per authoring application.
export const copyCommandMenuItemAvailabilityToNativePageKeyOverride = (
  overrides: unknown,
): unknown => {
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

export const removeCommandMenuItemNativePageKeyOverride = (
  overrides: unknown,
): unknown => {
  if (!isPlainObject(overrides)) {
    return overrides;
  }

  const removeFromEntry = (entry: Record<string, unknown>) => {
    const { [NATIVE_PAGE_KEY_KEY]: _nativePageKey, ...rest } = entry;

    return rest;
  };

  if (CORE_OBJECT_NAME_KEY in overrides || NATIVE_PAGE_KEY_KEY in overrides) {
    return removeFromEntry(overrides);
  }

  return Object.fromEntries(
    Object.entries(overrides).map(([author, entry]) => [
      author,
      isPlainObject(entry) ? removeFromEntry(entry) : entry,
    ]),
  );
};
