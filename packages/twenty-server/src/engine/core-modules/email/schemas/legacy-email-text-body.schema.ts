import {
  buildEmailDocument,
  convertTextToTipTapNodes,
  type EmailDocument,
  TIPTAP_NODE_TYPES,
} from 'twenty-shared/utils';
import { z } from 'zod';

// TODO(@neo773): remove once apps posting to the inbox send { blocks } bodies
export const legacyEmailTextBodySchema = z
  .object({ type: z.literal('text'), text: z.string() })
  .transform(({ text }): EmailDocument =>
    buildEmailDocument([
      {
        type: TIPTAP_NODE_TYPES.PARAGRAPH,
        content: convertTextToTipTapNodes(text, []),
      },
    ]),
  );
