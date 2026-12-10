import { TIPTAP_NODE_TYPES } from './tiptap-node-types';

const MESSAGE_BLOCK_NODE_TYPES = [
  TIPTAP_NODE_TYPES.PARAGRAPH,
  TIPTAP_NODE_TYPES.HEADING,
  TIPTAP_NODE_TYPES.BULLET_LIST,
  TIPTAP_NODE_TYPES.ORDERED_LIST,
  TIPTAP_NODE_TYPES.BLOCKQUOTE,
  TIPTAP_NODE_TYPES.IMAGE,
] as const;

const DESIGNED_BLOCK_NODE_TYPES = [
  ...MESSAGE_BLOCK_NODE_TYPES,
  TIPTAP_NODE_TYPES.SECTION,
  TIPTAP_NODE_TYPES.COLUMNS,
  TIPTAP_NODE_TYPES.BUTTON,
  TIPTAP_NODE_TYPES.DIVIDER,
  TIPTAP_NODE_TYPES.HTML,
  TIPTAP_NODE_TYPES.HTML_DOCUMENT,
] as const;

// message: emails one person writes to another (composer, replies, agent emails)
// designed: emails built as templates (campaigns, workflow steps)
export const EMAIL_DOCUMENT_SURFACES = {
  message: {
    blockNodeTypes: MESSAGE_BLOCK_NODE_TYPES,
    isHtmlModeAllowed: false,
  },
  designed: {
    blockNodeTypes: DESIGNED_BLOCK_NODE_TYPES,
    isHtmlModeAllowed: true,
  },
} as const;

export type EmailDocumentSurface = keyof typeof EMAIL_DOCUMENT_SURFACES;

export type EmailDocumentBlockNodeType =
  (typeof DESIGNED_BLOCK_NODE_TYPES)[number];
