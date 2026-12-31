import { Editor } from '@tiptap/core';
import { Document } from '@tiptap/extension-document';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Text } from '@tiptap/extension-text';

import { ToolTag } from '@/tool-reference/extensions/ToolTag';
import { getToolTagContent } from '@/tool-reference/utils/getToolTagContent';

// Mock ReactNodeViewRenderer since we're testing in a non-DOM environment
jest.mock('@tiptap/react', () => ({
  mergeAttributes: jest.requireActual('@tiptap/react').mergeAttributes,
  ReactNodeViewRenderer: () => () => ({}),
}));

describe('ToolTag', () => {
  let editor: Editor;

  beforeEach(() => {
    editor = new Editor({
      extensions: [Document, Paragraph, Text, ToolTag],
      content: '<p></p>',
    });
  });

  afterEach(() => {
    editor?.destroy();
  });

  it('should register as an inline atom node', () => {
    const toolTagType = editor.schema.nodes.toolTag;

    expect(toolTagType).toBeDefined();
    expect(toolTagType.isInline).toBe(true);
    expect(toolTagType.isAtom).toBe(true);
  });

  it('should serialize a tool tag to the [[tool:...]] reference format', () => {
    editor.commands.setContent({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Use ' },
            {
              type: 'toolTag',
              attrs: {
                toolName: 'send_email',
                label: 'Send email',
                icon: 'IconMail',
              },
            },
            { type: 'text', text: ' now' },
          ],
        },
      ],
    });

    expect(editor.getText()).toBe('Use [[tool:send_email:Send email]] now');
  });

  it('should insert a picked tool as a reference followed by a space', () => {
    editor.commands.insertContent(
      getToolTagContent({
        name: 'send_email',
        label: 'Send email',
        icon: null,
      }),
    );

    expect(editor.getText()).toBe('[[tool:send_email:Send email]] ');
  });

  it('should keep the reference when a tool tag is copied and pasted', () => {
    editor.commands.insertContent(
      getToolTagContent({
        name: 'send_email',
        label: 'Send email',
        icon: 'IconMail',
      }),
    );

    editor.commands.setContent(editor.getHTML());

    expect(editor.getText()).toContain('[[tool:send_email:Send email]]');
  });
});
