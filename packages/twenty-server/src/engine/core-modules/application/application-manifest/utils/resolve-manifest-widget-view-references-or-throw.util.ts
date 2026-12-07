import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import {
  type AllFlatEntityOperationRecordByMetadataName,
  type FlatEntityOperationRecord,
} from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { getWidgetViewUniversalIdentifier } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/get-widget-view-universal-identifier.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

export const resolveManifestWidgetViewReferencesOrThrow = ({
  submittedWidgetOperations,
  expandedOperationsToMutate,
  existingFlatViewMaps,
  privateViewUniversalIdentifiers,
}: {
  submittedWidgetOperations?: FlatEntityOperationRecord<'pageLayoutWidget'>;
  expandedOperationsToMutate: AllFlatEntityOperationRecordByMetadataName;
  existingFlatViewMaps: MetadataFlatEntityMaps<'view'>;
  privateViewUniversalIdentifiers: ReadonlySet<string>;
}) => {
  const { pageLayoutWidget, view } = expandedOperationsToMutate;

  if (!isDefined(submittedWidgetOperations) || !isDefined(pageLayoutWidget)) {
    return;
  }

  for (const operation of [
    'flatEntityToCreate',
    'flatEntityToUpdate',
  ] as const) {
    for (const widget of Object.values(
      submittedWidgetOperations[operation],
    ).filter(isDefined)) {
      const viewIdentifier = getWidgetViewUniversalIdentifier(
        widget.universalConfiguration,
      );

      if (!isDefined(viewIdentifier)) {
        continue;
      }

      const viewExists =
        !isDefined(view?.flatEntityToDelete[viewIdentifier]) &&
        (isDefined(view?.flatEntityToCreate[viewIdentifier]) ||
          isDefined(
            findFlatEntityByUniversalIdentifier({
              flatEntityMaps: existingFlatViewMaps,
              universalIdentifier: viewIdentifier,
              excludedUniversalIdentifiers: privateViewUniversalIdentifiers,
            }),
          ));

      if (viewExists) {
        continue;
      }

      if (
        widget.universalConfiguration.configurationType !==
        WidgetConfigurationType.FIELD
      ) {
        throw new ApplicationException(
          `View not found for universal identifier: ${viewIdentifier}`,
          ApplicationExceptionCode.ENTITY_NOT_FOUND,
        );
      }

      pageLayoutWidget[operation][widget.universalIdentifier] = {
        ...widget,
        universalConfiguration: {
          ...widget.universalConfiguration,
          viewId: undefined,
        },
      };
    }
  }
};
