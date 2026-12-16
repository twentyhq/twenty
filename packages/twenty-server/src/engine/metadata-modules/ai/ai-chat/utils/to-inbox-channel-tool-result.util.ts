import { type FlatInboxChannelWithRoleIds } from 'src/engine/metadata-modules/inbox-channel/types/flat-inbox-channel-with-role-ids.type';

export const toInboxChannelToolResult = ({
  id,
  name,
  icon,
  color,
  position,
  roleIds,
}: Pick<
  FlatInboxChannelWithRoleIds,
  'id' | 'name' | 'icon' | 'color' | 'position' | 'roleIds'
>) => ({
  id,
  name,
  icon,
  color,
  position,
  roleIds,
});
