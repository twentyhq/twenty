import { type Sharing } from '@/object-record/record-sharing/types/Sharing';
import { type MetadataShareAccessLevel } from '~/generated-metadata/graphql';

export const buildReadOnlySharing = (
  isPrivate: boolean,
): Sharing<MetadataShareAccessLevel> => ({
  isShareable: true,
  isPrivate,
  canManageSharing: false,
  hasManagedGeneralAccess: false,
  roles: [],
  shares: [],
});
