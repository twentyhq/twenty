import { isDefined } from 'twenty-shared/utils';

export const resolveNullableName = async ({
  name,
  resolve,
}: {
  name: string | null | undefined;
  resolve: (name: string) => Promise<string>;
}): Promise<string | null | undefined> =>
  isDefined(name) ? resolve(name) : name;
