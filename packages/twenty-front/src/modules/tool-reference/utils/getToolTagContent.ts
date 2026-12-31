import { type JSONContent } from '@tiptap/react';

import { type ToolReferenceItem } from '@/tool-reference/types/ToolReferenceItem';

export const getToolTagContent = ({
  name,
  label,
  icon,
}: Pick<ToolReferenceItem, 'name' | 'label' | 'icon'>): JSONContent[] => [
  { type: 'toolTag', attrs: { toolName: name, label, icon } },
  { type: 'text', text: ' ' },
];
