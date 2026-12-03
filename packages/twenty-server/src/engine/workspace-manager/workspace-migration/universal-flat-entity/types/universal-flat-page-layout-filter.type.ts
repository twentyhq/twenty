import { type PageLayoutFilterEntity } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { type UniversalFlatEntityFrom } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-from.type';

export type UniversalFlatPageLayoutFilter = UniversalFlatEntityFrom<
  PageLayoutFilterEntity,
  'pageLayoutFilter'
>;
