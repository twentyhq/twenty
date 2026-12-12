import { isDefined } from 'twenty-shared/utils';

// null clears a setting and undefined keeps it, so only a name is resolved
export const resolveNullableName = async ({
  name,
  resolve,
}: {
  name: string | null | undefined;
  resolve: (name: string) => Promise<string>;
}): Promise<string | null | undefined> =>
  isDefined(name) ? resolve(name) : name;
