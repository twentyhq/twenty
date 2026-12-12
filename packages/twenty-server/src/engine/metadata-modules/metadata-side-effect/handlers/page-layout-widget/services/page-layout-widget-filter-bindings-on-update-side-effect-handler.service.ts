import { Injectable } from '@nestjs/common';

import {
  fromArrayToUniqueKeyRecord,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { getIncompatiblePageLayoutFilterBindingsForUpdatedWidget } from 'src/engine/metadata-modules/metadata-side-effect/handlers/page-layout-widget/utils/get-incompatible-page-layout-filter-bindings-for-updated-widget.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { dispatchIsActiveUpdateToAuthoredOverride } from 'src/engine/metadata-modules/overrides/utils/dispatch-is-active-update-to-authored-override.util';

@Injectable()
export class PageLayoutWidgetFilterBindingsOnUpdateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'update',
    metadataName: 'pageLayoutWidget',
    name: 'pageLayoutWidgetFilterBindingsOnUpdate',
    description:
      'When a widget changes type, object or tab, or is reactivated, switch off its saved dashboard filter bindings that no longer fit it. A binding the caller changes in the same migration is left to the builder, so a replacement sent with the widget edit wins. The switch-off is authored by the workspace so an app-owned binding keeps its manifest value. Noop when the widget is deactivated, or when the filter, tab or field is unavailable.',
  },
) {
  buildSideEffects({
    flatEntity: updatedWidget,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
    context: { workspaceCustomApplicationUniversalIdentifier },
  }: BuildSideEffectsArgs<'pageLayoutWidget'>): MetadataSideEffectResult {
    const bindingsToDeactivate =
      getIncompatiblePageLayoutFilterBindingsForUpdatedWidget({
        updatedWidget,
        allFlatEntityOperationRecordByMetadataName,
        relatedFlatEntityMaps,
      });

    if (!isNonEmptyArray(bindingsToDeactivate)) {
      return { status: 'noop' };
    }

    return {
      status: 'success',
      operations: {
        pageLayoutFilterBinding: {
          flatEntityToUpdate: fromArrayToUniqueKeyRecord({
            array: bindingsToDeactivate.map((binding) =>
              dispatchIsActiveUpdateToAuthoredOverride({
                metadataName: 'pageLayoutFilterBinding',
                flatEntity: binding,
                isActive: false,
                authorUniversalIdentifier:
                  workspaceCustomApplicationUniversalIdentifier,
                workspaceCustomApplicationUniversalIdentifier,
              }),
            ),
            uniqueKey: 'universalIdentifier',
          }),
        },
      },
    };
  }
}
