import { type ComponentProps } from 'react';

import { type ApprovalCard } from '../src/components/feedback/ApprovalCard/ApprovalCard';

export const APPROVAL_CARD_PROP_DESCRIPTIONS = {
  title:
    'What the card asks about, truncated on one line unless isTitleTruncated is false. Leave every header slot empty for a card without a header.',
  icon: 'Optional decorative icon node shown before the title.',
  titleEndElement:
    'Optional node shown right after the title with its typography, such as a record chip. It stays visible while the title truncates.',
  headerEndElement:
    'Optional node at the end of the header row with its own typography, such as a CountPager.',
  description: 'Optional supporting text shown under the title.',
  isTitleTruncated:
    'Truncates the title on one line. Set false for a title that must wrap, such as a question. Defaults to true.',
  contentVariant:
    "How the content is framed: 'boxed' is a white bordered box with inner spacing, 'boxedFlush' the same box without inner spacing for lists that draw their own rows, 'plain' no box. Defaults to 'boxed'.",
  outcome:
    'Optional nodes shown under the content, each spaced like a section, such as the result of a decision.',
  hint: 'Optional supporting text shown at the start of the footer.',
  actions:
    'Footer controls that answer the request, usually small Buttons with the primary action last. Omit them and hint for a card without a footer.',
  isPadded:
    'Insets the sections from the border and spaces them apart. Set false for sections that run edge to edge. Defaults to true.',
  children: 'What the person reviews or fills in before answering.',
  className: 'Additional class names merged onto the root.',
  style: 'Inline styles forwarded to the root.',
  ref: 'Ref to the root div, or the element supplied through render.',
  render: 'Element or callback composition for the root.',
} satisfies Partial<Record<keyof ComponentProps<typeof ApprovalCard>, string>>;
