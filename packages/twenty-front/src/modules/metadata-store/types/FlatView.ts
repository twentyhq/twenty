import { type MetadataOneToManyChildEntityKey } from '@/metadata-store/types/MetadataOneToManyChildEntityKey';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';

export type FlatView = Omit<
  ViewWithRelations,
  MetadataOneToManyChildEntityKey<'views'>
>;
