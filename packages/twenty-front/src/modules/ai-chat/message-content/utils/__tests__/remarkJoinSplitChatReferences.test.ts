import { PROTECTED_CHAT_REFERENCE_MARKER } from '@/ai-chat/message-content/constants/ProtectedChatReferenceMarker';
import { remarkJoinSplitChatReferences } from '@/ai-chat/message-content/utils/remarkJoinSplitChatReferences';

const MARKER = PROTECTED_CHAT_REFERENCE_MARKER;
const MEMBER_REFERENCE_START = `${MARKER}[[record:workspaceMember:acd837ae-5e8d-4736-940c-a99e49e363d4:`;

type MarkdownTestNode = {
  type: string;
  value?: string;
  url?: string;
  children?: MarkdownTestNode[];
};

const text = (value: string): MarkdownTestNode => ({ type: 'text', value });

const link = (url: string, value: string): MarkdownTestNode => ({
  type: 'link',
  url,
  children: [text(value)],
});

const paragraph = (...children: MarkdownTestNode[]): MarkdownTestNode => ({
  type: 'root',
  children: [{ type: 'paragraph', children }],
});

describe('remarkJoinSplitChatReferences', () => {
  it('should join an email autolinked inside a reference label', () => {
    const tree = paragraph(
      text(MEMBER_REFERENCE_START),
      link('mailto:martin@twenty.com', 'martin@twenty.com'),
      text(']]Je pense'),
    );

    remarkJoinSplitChatReferences()(tree);

    expect(tree).toEqual(
      paragraph(text(`${MEMBER_REFERENCE_START}martin@twenty.com]]Je pense`)),
    );
  });

  it('should join a URL and inline HTML split across two references', () => {
    const tree = paragraph(
      text(`Ask ${MEMBER_REFERENCE_START}`),
      link('http://www.acme.com', 'www.acme.com'),
      text(` team]] and ${MEMBER_REFERENCE_START}Mia `),
      { type: 'html', value: '<Lee>' },
      text(']] today'),
    );

    remarkJoinSplitChatReferences()(tree);

    expect(tree).toEqual(
      paragraph(
        text(
          `Ask ${MEMBER_REFERENCE_START}www.acme.com team]] and ${MEMBER_REFERENCE_START}Mia <Lee>]] today`,
        ),
      ),
    );
  });

  it('should join a reference nested in emphasis', () => {
    const tree = paragraph({
      type: 'strong',
      children: [
        text(MEMBER_REFERENCE_START),
        link('mailto:martin@twenty.com', 'martin@twenty.com'),
        text(']]'),
      ],
    });

    remarkJoinSplitChatReferences()(tree);

    expect(tree).toEqual(
      paragraph({
        type: 'strong',
        children: [text(`${MEMBER_REFERENCE_START}martin@twenty.com]]`)],
      }),
    );
  });

  it('should keep links outside references', () => {
    const tree = paragraph(
      text(`${MEMBER_REFERENCE_START}Mia]] wrote to `),
      link('mailto:martin@twenty.com', 'martin@twenty.com'),
      text(` about [[record:company:a1b2c3d4-e5f6-7890-abcd-ef1234567890:`),
      link('http://www.acme.com', 'www.acme.com'),
    );
    const expectedTree = structuredClone(tree);

    remarkJoinSplitChatReferences()(tree);

    expect(tree).toEqual(expectedTree);
  });
});
