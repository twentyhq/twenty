import { type PageLayoutFilterBindingEntity } from 'src/engine/metadata-modules/page-layout-filter-binding/entities/page-layout-filter-binding.entity';
import { type UniversalFlatEntityFrom } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-from.type';

export type UniversalFlatPageLayoutFilterBinding = UniversalFlatEntityFrom<
  PageLayoutFilterBindingEntity,
  'pageLayoutFilterBinding'
>;
