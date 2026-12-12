import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import {
  type CompleteViewChildrenFlatOperations,
  type CompleteViewChildrenMaps,
  type CompleteViewFieldSpec,
  type CompleteViewFilterGroupSpec,
  type CompleteViewFilterSpec,
  type CompleteViewGroupSpec,
  type CompleteViewSortSpec,
} from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import { buildViewFieldFlatOperations } from 'src/engine/metadata-modules/flat-view/utils/build-view-field-flat-operations.util';
import { buildViewFilterAndFilterGroupFlatOperationsOrThrow } from 'src/engine/metadata-modules/flat-view/utils/build-view-filter-and-filter-group-flat-operations-or-throw.util';
import { buildViewGroupFlatOperationsOrThrow } from 'src/engine/metadata-modules/flat-view/utils/build-view-group-flat-operations-or-throw.util';
import { buildViewSortFlatOperations } from 'src/engine/metadata-modules/flat-view/utils/build-view-sort-flat-operations.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

type BuildCompleteViewChildrenFlatOperationsOrThrowArgs = {
  viewId: string;
  flatApplication: FlatApplication;
  // View groups the view update itself creates or deletes (group-by change)
  viewGroupOperations?: FlatEntityToCreateDeleteUpdate<'viewGroup'>;
  fields?: CompleteViewFieldSpec[];
  filterGroups?: CompleteViewFilterGroupSpec[];
  filters?: CompleteViewFilterSpec[];
  sorts?: CompleteViewSortSpec[];
  viewGroups?: CompleteViewGroupSpec[];
} & CompleteViewChildrenMaps;

export const buildCompleteViewChildrenFlatOperationsOrThrow = ({
  viewId,
  flatApplication,
  viewGroupOperations,
  fields,
  filterGroups,
  filters,
  sorts,
  viewGroups,
  ...flatEntityMaps
}: BuildCompleteViewChildrenFlatOperationsOrThrowArgs): CompleteViewChildrenFlatOperations => {
  if (isDefined(filterGroups) && !isDefined(filters)) {
    throw new ViewException(
      t`filterGroups must be sent with the filters they contain`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const emptyViewGroupOperations: FlatEntityToCreateDeleteUpdate<'viewGroup'> =
    { flatEntityToCreate: [], flatEntityToUpdate: [], flatEntityToDelete: [] };

  return {
    ...(isDefined(fields) && {
      viewField: buildViewFieldFlatOperations({
        viewId,
        flatApplication,
        fields,
        ...flatEntityMaps,
      }),
    }),
    ...(isDefined(filters) &&
      buildViewFilterAndFilterGroupFlatOperationsOrThrow({
        viewId,
        flatApplication,
        filters,
        filterGroups: filterGroups ?? [],
        ...flatEntityMaps,
      })),
    ...(isDefined(sorts) && {
      viewSort: buildViewSortFlatOperations({
        viewId,
        flatApplication,
        sorts,
        ...flatEntityMaps,
      }),
    }),
    ...(isDefined(viewGroups)
      ? {
          viewGroup: buildViewGroupFlatOperationsOrThrow({
            viewId,
            viewGroups,
            viewGroupOperations:
              viewGroupOperations ?? emptyViewGroupOperations,
            ...flatEntityMaps,
          }),
        }
      : isDefined(viewGroupOperations) && { viewGroup: viewGroupOperations }),
  };
};
