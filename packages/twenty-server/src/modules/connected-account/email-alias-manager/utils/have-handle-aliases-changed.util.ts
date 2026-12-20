import { isDefined } from 'twenty-shared/utils';

export const haveHandleAliasesChanged = ({
  previousHandleAliases,
  handleAliases,
}: {
  previousHandleAliases: string[] | null;
  handleAliases: string[];
}): boolean =>
  !isDefined(previousHandleAliases) ||
  previousHandleAliases.length !== handleAliases.length ||
  handleAliases.some(
    (handleAlias) => !previousHandleAliases.includes(handleAlias),
  );
