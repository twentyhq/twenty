import { Node } from '@tiptap/core';
import { mergeAttributes, ReactNodeViewRenderer } from '@tiptap/react';
import { formatToolReference } from 'twenty-shared/ai';

import { ToolChip } from '@/tool-reference/components/ToolChip';

export const ToolTag = Node.create({
  name: 'toolTag',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes: () => ({
    toolName: {
      default: null,
      parseHTML: (element) => element.getAttribute('data-tool-name'),
      renderHTML: (attributes) => ({
        'data-tool-name': attributes.toolName,
      }),
    },
    label: {
      default: '',
      parseHTML: (element) => element.getAttribute('data-label'),
      renderHTML: (attributes) => ({
        'data-label': attributes.label,
      }),
    },
    icon: {
      default: null,
      parseHTML: (element) => element.getAttribute('data-icon'),
      renderHTML: (attributes) => ({
        'data-icon': attributes.icon,
      }),
    },
  }),

  parseHTML: () => [{ tag: 'span[data-type="toolTag"]' }],

  renderHTML: ({ node, HTMLAttributes }) => {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'toolTag',
        class: 'tool-tag',
      }),
      node.attrs.label,
    ];
  },

  addNodeView: () => {
    return ReactNodeViewRenderer(ToolChip);
  },

  renderText: ({ node }) => {
    const { toolName, label } = node.attrs;

    return formatToolReference({ toolName, label });
  },
});
