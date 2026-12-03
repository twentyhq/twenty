import { isDefined } from 'twenty-shared/utils';

export const getChildrenByIds = <TChild>(
  childIds: string[] | undefined,
  childrenById: Map<string, TChild>,
): TChild[] =>
  (childIds ?? [])
    .map((childId) => childrenById.get(childId))
    .filter(isDefined);
