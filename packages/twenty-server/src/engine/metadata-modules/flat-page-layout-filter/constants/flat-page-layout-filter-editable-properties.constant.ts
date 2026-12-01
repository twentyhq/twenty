import { type MetadataEntityPropertyName } from 'src/engine/metadata-modules/flat-entity/constant/all-entity-properties-configuration-by-metadata-name.constant';

export const FLAT_PAGE_LAYOUT_FILTER_EDITABLE_PROPERTIES = [
  'label',
  'icon',
  'position',
  'defaultValue',
] as const satisfies MetadataEntityPropertyName<'pageLayoutFilter'>[];
