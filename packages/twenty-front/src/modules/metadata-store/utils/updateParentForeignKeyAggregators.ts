import { type MetadataOneToManyRelation } from '@/metadata-store/types/MetadataOneToManyRelation';

type ParentRow = { id: string } & Record<string, unknown>;

// Parents without the array have not loaded the relation and stay untouched
export const updateParentForeignKeyAggregators = ({
  parents,
  relation: { foreignKey, foreignKeyAggregator },
  addedChildren = [],
  removedChildren = [],
}: {
  parents: ParentRow[];
  relation: MetadataOneToManyRelation;
  addedChildren?: object[];
  removedChildren?: object[];
}): ParentRow[] | undefined => {
  const addedChildIdsByParentId = new Map<string, string[]>();
  const removedChildIds = new Set<string>();

  for (const child of addedChildren as ParentRow[]) {
    const parentId = child[foreignKey];

    if (typeof parentId !== 'string') {
      continue;
    }

    addedChildIdsByParentId.set(parentId, [
      ...(addedChildIdsByParentId.get(parentId) ?? []),
      child.id,
    ]);
  }

  for (const child of removedChildren as ParentRow[]) {
    removedChildIds.add(child.id);
  }

  let hasChanged = false;

  const updatedParents = parents.map((parent) => {
    const childIds = parent[foreignKeyAggregator];

    if (!Array.isArray(childIds)) {
      return parent;
    }

    const addedChildIds = (addedChildIdsByParentId.get(parent.id) ?? []).filter(
      (childId) => !childIds.includes(childId),
    );
    const keptChildIds = (childIds as string[]).filter(
      (childId) => !removedChildIds.has(childId),
    );

    if (addedChildIds.length === 0 && keptChildIds.length === childIds.length) {
      return parent;
    }

    hasChanged = true;

    return {
      ...parent,
      [foreignKeyAggregator]: [...keptChildIds, ...addedChildIds],
    };
  });

  return hasChanged ? updatedParents : undefined;
};
