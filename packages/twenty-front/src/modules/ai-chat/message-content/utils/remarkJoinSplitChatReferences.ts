import { PROTECTED_CHAT_REFERENCE_MARKER } from '@/ai-chat/message-content/constants/ProtectedChatReferenceMarker';
import { isString } from '@sniptt/guards';
import { CHAT_REFERENCE_BODY_PATTERN } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

type MarkdownNode = {
  type: string;
  value?: string;
  children?: MarkdownNode[];
};

type MarkdownTextNode = MarkdownNode & { type: 'text'; value: string };

const UNCLOSED_PROTECTED_CHAT_REFERENCE_REGEX = new RegExp(
  `${PROTECTED_CHAT_REFERENCE_MARKER}\\[\\[${CHAT_REFERENCE_BODY_PATTERN}(?:\\[[^\\[\\]\\n\\r]*)?$`,
);

const isUnclosedProtectedChatReferenceText = (
  node: MarkdownNode | undefined,
): node is MarkdownTextNode =>
  node?.type === 'text' &&
  isString(node.value) &&
  UNCLOSED_PROTECTED_CHAT_REFERENCE_REGEX.test(node.value);

const getMarkdownNodeText = (node: MarkdownNode): string =>
  node.value ?? (node.children ?? []).map(getMarkdownNodeText).join('');

const joinSplitChatReferences = (node: MarkdownNode) => {
  if (!isDefined(node.children)) {
    return;
  }

  const joinedChildren: MarkdownNode[] = [];

  for (const child of node.children) {
    const previousChild = joinedChildren.at(-1);

    if (isUnclosedProtectedChatReferenceText(previousChild)) {
      previousChild.value += getMarkdownNodeText(child);
      continue;
    }

    joinSplitChatReferences(child);
    joinedChildren.push(child);
  }

  node.children = joinedChildren;
};

// GFM autolinks and inline HTML apply to unescaped text, so an email, URL or <tag> in a label splits the reference into sibling nodes.
export const remarkJoinSplitChatReferences = () => joinSplitChatReferences;
