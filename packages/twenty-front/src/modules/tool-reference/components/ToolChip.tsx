import { type NodeViewProps } from '@tiptap/core';
import { NodeViewWrapper } from '@tiptap/react';
import { useIcons } from 'twenty-ui/icon/provider';
import { Chip } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';

import { DEFAULT_TOOL_ICON } from '@/tool-reference/constants/DefaultToolIcon';
import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';

type ToolChipProps = Pick<NodeViewProps, 'node'>;

export const ToolChip = ({ node }: ToolChipProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();
  const Icon = getIcon(node.attrs.icon ?? DEFAULT_TOOL_ICON);

  return (
    <NodeViewWrapper as="span" style={{ display: 'inline' }}>
      <Chip
        variant="soft"
        startElement={
          <Icon size={theme.icon.size.sm} stroke={theme.icon.stroke.sm} />
        }
      >
        {getChipLabel(node.attrs.label).content}
      </Chip>
    </NodeViewWrapper>
  );
};
