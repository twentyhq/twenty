import { isNonEmptyString } from '@sniptt/guards';

export const computeDisplayedMetadataRelationParentIds = ({
  parentIds,
  isRelationLoaded,
}: {
  parentIds: (string | null | undefined)[];
  isRelationLoaded: (parentId: string) => boolean;
}) => {
  const displayedParentIds = [...new Set(parentIds.filter(isNonEmptyString))];

  return {
    displayedParentIds,
    parentIdsWithoutRelation: displayedParentIds.filter(
      (parentId) => !isRelationLoaded(parentId),
    ),
  };
};
