import { styled } from '@linaria/react';
import { Checkbox } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
`;

type SettingsRolePermissionsInboxChannelTableRowProps = {
  channel: Pick<AiChatChannel, 'id' | 'name' | 'icon' | 'color'>;
  isChecked: boolean;
  isEditable: boolean;
  onToggle: () => void;
};

export const SettingsRolePermissionsInboxChannelTableRow = ({
  channel,
  isChecked,
  isEditable,
  onToggle,
}: SettingsRolePermissionsInboxChannelTableRowProps) => (
  <TableRow
    gridAutoColumns="1fr 24px"
    onClick={isEditable ? onToggle : undefined}
    cursor={isEditable ? 'pointer' : 'default'}
  >
    <TableCell gap={themeCssVariables.spacing[2]}>
      <AiChatChannelIcon channel={channel} />
      <StyledName>{channel.name}</StyledName>
    </TableCell>
    <TableCell
      align="right"
      padding={`0 ${themeCssVariables.spacing[1]} 0 ${themeCssVariables.spacing[2]}`}
      onClick={(event) => event.stopPropagation()}
    >
      <Checkbox
        aria-label={channel.name}
        checked={isChecked}
        disabled={!isEditable}
        onCheckedChange={onToggle}
      />
    </TableCell>
  </TableRow>
);
