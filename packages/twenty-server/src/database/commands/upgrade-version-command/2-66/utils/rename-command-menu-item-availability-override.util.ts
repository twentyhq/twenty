import { isPlainObject } from 'twenty-shared/utils';

export type CommandMenuItemAvailabilityOverrideRename = {
  fromKey: string;
  toKey: string;
  fromValue: string;
  toValue: string;
};

const renameOverrideEntry = ({
  entry,
  rename: { fromKey, toKey, fromValue, toValue },
}: {
  entry: Record<string, unknown>;
  rename: CommandMenuItemAvailabilityOverrideRename;
}): Record<string, unknown> => {
  if (!(fromKey in entry)) {
    return entry;
  }

  const { [fromKey]: value, ...rest } = entry;

  return { ...rest, [toKey]: value === fromValue ? toValue : value };
};

export const renameCommandMenuItemAvailabilityOverride = ({
  overrides,
  rename,
}: {
  overrides: unknown;
  rename: CommandMenuItemAvailabilityOverrideRename;
}): unknown => {
  if (!isPlainObject(overrides)) {
    return overrides;
  }

  if (rename.fromKey in overrides) {
    return renameOverrideEntry({ entry: overrides, rename });
  }

  return Object.fromEntries(
    Object.entries(overrides).map(([author, entry]) => [
      author,
      isPlainObject(entry) ? renameOverrideEntry({ entry, rename }) : entry,
    ]),
  );
};
