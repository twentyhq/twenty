import { type InboxChannelAccessLevel } from '@/inbox/sharing/types/InboxChannelAccessLevel';
import { type Sharing } from '@/object-record/record-sharing/types/Sharing';
import { type InboxChannelSharingFieldsFragment } from '~/generated-metadata/graphql';

export const buildInboxChannelSharing = ({
  roles,
  shares,
}: Pick<
  InboxChannelSharingFieldsFragment,
  'roles' | 'shares'
>): Sharing<InboxChannelAccessLevel> => ({
  isShareable: true,
  isPrivate: true,
  canManageSharing: true,
  hasManagedGeneralAccess: false,
  roles,
  shares: shares.map((share) => ({
    ...share,
    principalRoleId: null,
    accessLevel: 'PARTICIPANT',
  })),
});
