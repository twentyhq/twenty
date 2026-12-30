import { type Sharing } from '@/object-record/record-sharing/types/Sharing';
import {
  MetadataShareAccessLevel,
  type MetadataSharingFieldsFragment,
  RecordSharePrincipalType,
  RecordShareRowCause,
} from '~/generated-metadata/graphql';

export const buildMetadataSharing = ({
  metadataSharing: { roles, shares },
  isPrivate,
  ownerWorkspaceMemberId,
}: {
  metadataSharing: Pick<MetadataSharingFieldsFragment, 'roles' | 'shares'>;
  isPrivate: boolean;
  ownerWorkspaceMemberId: string;
}): Sharing<MetadataShareAccessLevel> => ({
  isShareable: true,
  isPrivate,
  canManageSharing: true,
  hasManagedGeneralAccess: false,
  roles,
  shares: [
    {
      id: ownerWorkspaceMemberId,
      principalId: ownerWorkspaceMemberId,
      principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
      principalRoleId: null,
      accessLevel: MetadataShareAccessLevel.EDITOR,
      rowCause: RecordShareRowCause.OWNER,
    },
    ...shares.map((share) => ({
      ...share,
      principalRoleId: null,
      rowCause: RecordShareRowCause.MANUAL,
    })),
  ],
});
