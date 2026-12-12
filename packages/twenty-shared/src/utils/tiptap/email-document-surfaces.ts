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
  // TODO(@FelixMalfait): after 2027-06-11, reject an htmlDocument next to other blocks (kept for bodies stored
  // before HTML mode): accept it alone only, and migrate stored mixed bodies keeping their variables raw.
  TIPTAP_NODE_TYPES.HTML_DOCUMENT,
] as const;

// message: person-to-person emails (composer, agents); designed: templates (campaigns, workflows)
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
