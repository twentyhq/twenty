import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type CompleteViewFilterGroupSpec } from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

export const sortCompleteViewFilterGroupsParentFirstOrThrow = (
  filterGroups: CompleteViewFilterGroupSpec[],
): CompleteViewFilterGroupSpec[] => {
  const filterGroupIds = new Set(filterGroups.map(({ id }) => id));
  const rootFilterGroups = filterGroups.filter(
    ({ parentFilterGroupId }) => !isDefined(parentFilterGroupId),
  );

  // Record queries read only one top-level group
  if (rootFilterGroups.length > 1) {
    throw new ViewException(
      t`filterGroups can have only one group without parentFilterGroupId; nest the others under it`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const missingParentFilterGroupId = filterGroups
    .map(({ parentFilterGroupId }) => parentFilterGroupId)
    .find(
      (parentFilterGroupId): parentFilterGroupId is string =>
        isDefined(parentFilterGroupId) &&
        !filterGroupIds.has(parentFilterGroupId),
    );

  if (isDefined(missingParentFilterGroupId)) {
    throw new ViewException(
      t`Filter group "${missingParentFilterGroupId}" is not in filterGroups`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const sortedFilterGroups: CompleteViewFilterGroupSpec[] = [];
  const placedFilterGroupIds = new Set<string>();
  let remainingFilterGroups = filterGroups;

  while (remainingFilterGroups.length > 0) {
    const placeableFilterGroups = remainingFilterGroups.filter(
      ({ parentFilterGroupId }) =>
        !isDefined(parentFilterGroupId) ||
        placedFilterGroupIds.has(parentFilterGroupId),
    );

    if (placeableFilterGroups.length === 0) {
      throw new ViewException(
        t`Filter groups cannot contain each other`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    placeableFilterGroups.forEach((filterGroup) => {
      sortedFilterGroups.push(filterGroup);
      placedFilterGroupIds.add(filterGroup.id);
    });
    remainingFilterGroups = remainingFilterGroups.filter(
      ({ id }) => !placedFilterGroupIds.has(id),
    );
  }

  return sortedFilterGroups;
};
