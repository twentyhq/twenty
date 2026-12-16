import { z } from 'zod';

import { capitalize } from '@/utils/strings/capitalize';

import { type EmailDocumentNode } from './email-document-node';
import { EMAIL_DOCUMENT_SCHEMA_VERSION } from './email-document-schema-version';
import { type EmailDocumentBlockNodeType } from './email-document-block-node-type';
import { type EmailDocumentSurface } from './email-document-surface';
import { EMAIL_DOCUMENT_SURFACES } from './email-document-surfaces';
import { TIPTAP_MARK_TYPES } from './tiptap-mark-types';
import { TIPTAP_NODE_TYPES } from './tiptap-node-types';

const styleAttributeSchema = z
  .record(
    z
      .string()
      .regex(/^[a-zA-Z]+$/)
      .max(40),
    z.string().max(400),
  )
  .meta({ id: 'emailStyleAttribute' })
  .optional();

const markSchema = z.discriminatedUnion('type', [
  z.looseObject({ type: z.literal(TIPTAP_MARK_TYPES.BOLD) }),
  z.looseObject({ type: z.literal(TIPTAP_MARK_TYPES.ITALIC) }),
  z.looseObject({ type: z.literal(TIPTAP_MARK_TYPES.UNDERLINE) }),
  z.looseObject({ type: z.literal(TIPTAP_MARK_TYPES.STRIKE) }),
  z.looseObject({
    type: z.literal(TIPTAP_MARK_TYPES.LINK),
    attrs: z.looseObject({ href: z.string().max(4_000) }).optional(),
  }),
]);

const textNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.TEXT),
  text: z.string().min(1),
  marks: z.array(markSchema).optional(),
});

const variableTagNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.VARIABLE_TAG),
  attrs: z.looseObject({ variable: z.string().nullable() }),
});

const hardBreakNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.HARD_BREAK),
});

const inlineNodeSchema = z
  .discriminatedUnion('type', [
    textNodeSchema,
    variableTagNodeSchema,
    hardBreakNodeSchema,
  ])
  .meta({ id: 'emailInlineNode' });

const paragraphNodeSchema = z
  .looseObject({
    type: z.literal(TIPTAP_NODE_TYPES.PARAGRAPH),
    attrs: z.looseObject({ style: styleAttributeSchema.nullable() }).optional(),
    content: z.array(inlineNodeSchema).optional(),
  })
  .meta({ id: 'emailParagraphNode' });

const headingNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.HEADING),
  attrs: z.looseObject({
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    style: styleAttributeSchema.nullable(),
  }),
  content: z.array(inlineNodeSchema).optional(),
});

const blockquoteNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.BLOCKQUOTE),
  attrs: z.looseObject({ style: styleAttributeSchema.nullable() }).optional(),
  content: z.array(paragraphNodeSchema).min(1),
});

const imageNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.IMAGE),
  attrs: z.looseObject({
    fileId: z.uuid().nullable().optional(),
    src: z.string().max(4_000),
    alt: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
    align: z.string().nullable().optional(),
    width: z.union([z.string(), z.number()]).nullable().optional(),
    href: z.string().max(4_000).nullable().optional(),
  }),
});

const buttonNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.BUTTON),
  attrs: z.looseObject({
    href: z.string().max(4_000).nullable(),
    style: styleAttributeSchema,
  }),
  content: z
    .array(
      z.looseObject({
        type: z.literal(TIPTAP_NODE_TYPES.TEXT),
        text: z.string().min(1),
      }),
    )
    .optional(),
});

const dividerNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.DIVIDER),
  attrs: z.looseObject({ style: styleAttributeSchema }),
});

const htmlNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.HTML),
  attrs: z.looseObject({ html: z.string().max(100_000) }),
});

const tableCellAttributesSchema = z
  .looseObject({
    colspan: z.int().min(1).optional(),
    rowspan: z.int().min(1).optional(),
    colwidth: z.array(z.number()).nullable().optional(),
  })
  .optional();

const htmlDocumentNodeSchema = z.looseObject({
  type: z.literal(TIPTAP_NODE_TYPES.HTML_DOCUMENT),
  attrs: z.looseObject({ html: z.string() }),
});

const canvasThemeAttributeSchema = z.looseObject({
  pageBackground: z.string().optional(),
  pagePadding: z.string().optional(),
  textAlign: z.enum(['left', 'center', 'right']).optional(),
  bodyBackground: z.string().optional(),
  textColor: z.string().optional(),
  width: z.string().optional(),
  padding: z.string().optional(),
  cornerRadius: z.string().optional(),
  borderWidth: z.string().optional(),
  borderColor: z.string().optional(),
});

export const buildEmailDocumentSchema = (surface: EmailDocumentSurface) => {
  const { blockNodeTypes } = EMAIL_DOCUMENT_SURFACES[surface];

  const blockContentSchema = z.array(
    z.lazy((): z.ZodType<EmailDocumentNode> => blockNodeSchema),
  );

  const listItemNodeSchema = z
    .looseObject({
      type: z.literal(TIPTAP_NODE_TYPES.LIST_ITEM),
      attrs: z.looseObject({}).optional(),
      content: blockContentSchema.min(1),
    })
    .meta({ id: `email${capitalize(surface)}ListItemNode` });

  const buildListNodeSchema = <
    TListType extends
      | typeof TIPTAP_NODE_TYPES.BULLET_LIST
      | typeof TIPTAP_NODE_TYPES.ORDERED_LIST,
  >(
    listType: TListType,
  ) =>
    z.looseObject({
      type: z.literal(listType),
      attrs: z.looseObject({}).optional(),
      content: z.array(listItemNodeSchema).min(1),
    });

  const buildStyledContainerNodeSchema = <
    TContainerType extends
      | typeof TIPTAP_NODE_TYPES.SECTION
      | typeof TIPTAP_NODE_TYPES.COLUMN,
  >(
    containerType: TContainerType,
  ) =>
    z.looseObject({
      type: z.literal(containerType),
      attrs: z.looseObject({ style: styleAttributeSchema }),
      content: blockContentSchema.min(1),
    });

  const columnNodeSchema = buildStyledContainerNodeSchema(
    TIPTAP_NODE_TYPES.COLUMN,
  );

  const taskItemNodeSchema = z.looseObject({
    type: z.literal(TIPTAP_NODE_TYPES.TASK_ITEM),
    attrs: z.looseObject({ checked: z.boolean() }),
    content: blockContentSchema.min(1),
  });

  const buildTableCellNodeSchema = <
    TTableCellType extends
      | typeof TIPTAP_NODE_TYPES.TABLE_CELL
      | typeof TIPTAP_NODE_TYPES.TABLE_HEADER,
  >(
    tableCellType: TTableCellType,
  ) =>
    z.looseObject({
      type: z.literal(tableCellType),
      attrs: tableCellAttributesSchema,
      content: blockContentSchema.min(1),
    });

  const tableRowNodeSchema = z.looseObject({
    type: z.literal(TIPTAP_NODE_TYPES.TABLE_ROW),
    content: z
      .array(
        z.discriminatedUnion('type', [
          buildTableCellNodeSchema(TIPTAP_NODE_TYPES.TABLE_CELL),
          buildTableCellNodeSchema(TIPTAP_NODE_TYPES.TABLE_HEADER),
        ]),
      )
      .min(1),
  });

  const blockNodeSchemaByType = {
    [TIPTAP_NODE_TYPES.PARAGRAPH]: paragraphNodeSchema,
    [TIPTAP_NODE_TYPES.HEADING]: headingNodeSchema,
    [TIPTAP_NODE_TYPES.BULLET_LIST]: buildListNodeSchema(
      TIPTAP_NODE_TYPES.BULLET_LIST,
    ),
    [TIPTAP_NODE_TYPES.ORDERED_LIST]: buildListNodeSchema(
      TIPTAP_NODE_TYPES.ORDERED_LIST,
    ),
    [TIPTAP_NODE_TYPES.TASK_LIST]: z.looseObject({
      type: z.literal(TIPTAP_NODE_TYPES.TASK_LIST),
      attrs: z.looseObject({}).optional(),
      content: z.array(taskItemNodeSchema).min(1),
    }),
    [TIPTAP_NODE_TYPES.BLOCKQUOTE]: blockquoteNodeSchema,
    [TIPTAP_NODE_TYPES.IMAGE]: imageNodeSchema,
    [TIPTAP_NODE_TYPES.TABLE]: z.looseObject({
      type: z.literal(TIPTAP_NODE_TYPES.TABLE),
      content: z.array(tableRowNodeSchema).min(1),
    }),
    [TIPTAP_NODE_TYPES.SECTION]: buildStyledContainerNodeSchema(
      TIPTAP_NODE_TYPES.SECTION,
    ),
    [TIPTAP_NODE_TYPES.COLUMNS]: z.looseObject({
      type: z.literal(TIPTAP_NODE_TYPES.COLUMNS),
      attrs: z.looseObject({ style: styleAttributeSchema }),
      content: z.array(columnNodeSchema).min(2).max(4),
    }),
    [TIPTAP_NODE_TYPES.BUTTON]: buttonNodeSchema,
    [TIPTAP_NODE_TYPES.DIVIDER]: dividerNodeSchema,
    [TIPTAP_NODE_TYPES.HTML]: htmlNodeSchema,
    [TIPTAP_NODE_TYPES.HTML_DOCUMENT]: htmlDocumentNodeSchema,
  } satisfies Record<EmailDocumentBlockNodeType, z.ZodType>;

  type BlockNodeSchema =
    (typeof blockNodeSchemaByType)[EmailDocumentBlockNodeType];

  // Every surface lists at least one block type
  const blockNodeSchemas = blockNodeTypes.map(
    (blockNodeType) => blockNodeSchemaByType[blockNodeType],
  ) as [BlockNodeSchema, ...BlockNodeSchema[]];

  const blockNodeSchema = z
    .discriminatedUnion('type', blockNodeSchemas)
    .meta({ id: `email${capitalize(surface)}BlockNode` });

  return z.looseObject({
    type: z.literal(TIPTAP_NODE_TYPES.DOCUMENT),
    attrs: z
      .looseObject({
        schemaVersion: z
          .int()
          .min(1)
          .max(EMAIL_DOCUMENT_SCHEMA_VERSION)
          .optional(),
        canvasTheme: canvasThemeAttributeSchema.nullable().optional(),
      })
      .optional(),
    content: blockContentSchema.optional(),
  });
};
