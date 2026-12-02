import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type WidgetViewState } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { isViewAnchoredToFieldWidgetRelation } from 'src/engine/metadata-modules/page-layout/tools/utils/is-view-anchored-to-field-widget-relation.util';

export const isRestorableFieldWidgetView = ({
  storedWidgetViewState,
  relationFlatFieldMetadata,
  flatViewFilterMaps,
}: {
  storedWidgetViewState: WidgetViewState | undefined;
  relationFlatFieldMetadata: Pick<
    FlatFieldMetadata,
    'relationTargetFieldMetadataId'
  >;
  flatViewFilterMaps: Pick<
    FlatEntityMaps<FlatViewFilter>,
    'byUniversalIdentifier'
  >;
}): boolean =>
  storedWidgetViewState?.status === 'VISIBLE' &&
  isViewAnchoredToFieldWidgetRelation({
    viewId: storedWidgetViewState.snapshot.flatView.id,
    relationFlatFieldMetadata,
    flatViewFilterMaps,
  });
