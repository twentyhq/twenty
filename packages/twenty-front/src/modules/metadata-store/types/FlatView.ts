import { type MetadataOneToManyChildEntityKey } from '@/metadata-store/types/MetadataOneToManyChildEntityKey';
import { type MetadataOneToManyForeignKeyAggregator } from '@/metadata-store/types/MetadataOneToManyForeignKeyAggregator';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';

// Child id arrays are only present once the view's relations have been loaded
export type FlatView = Omit<
  ViewWithRelations,
  MetadataOneToManyChildEntityKey<'views'>
> &
  Partial<Record<MetadataOneToManyForeignKeyAggregator<'views'>, string[]>>;
