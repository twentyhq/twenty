import { type ViewChildMetadataEntityKey } from '@/metadata-store/types/ViewChildMetadataEntityKey';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';

export type FlatView = Omit<ViewWithRelations, ViewChildMetadataEntityKey>;
