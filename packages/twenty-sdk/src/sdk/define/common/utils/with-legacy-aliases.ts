import { isPlainObject } from 'twenty-shared/utils';

export const withLegacyAliases = <
  TEntries extends Record<string, unknown>,
  const TAliases extends Record<string, unknown>,
>({
  entries,
  aliases,
}: {
  entries: TEntries;
  aliases: TAliases;
}): TEntries & TAliases => {
  const entriesWithAliases = { ...entries, ...aliases };

  for (const [name, alias] of Object.entries(aliases)) {
    const entry = entries[name];

    if (isPlainObject(entry) && isPlainObject(alias)) {
      Object.defineProperty(entriesWithAliases, name, {
        value: withLegacyAliases({ entries: entry, aliases: alias }),
      });
      continue;
    }

    Object.defineProperty(entriesWithAliases, name, { enumerable: false });
  }

  return entriesWithAliases;
};
