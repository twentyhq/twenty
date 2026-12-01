import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';

export type WidgetViewSnapshot = {
  flatView: FlatView;
  flatObjectMetadata: FlatObjectMetadata;
  activeViewFields: FlatViewField[];
  inactiveViewFields: FlatViewField[];
  viewFilters: FlatViewFilter[];
  viewFilterGroups: FlatViewFilterGroup[];
  viewSorts: FlatViewSort[];
};
