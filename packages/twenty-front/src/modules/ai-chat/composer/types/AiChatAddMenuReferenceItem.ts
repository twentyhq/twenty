import { type JSONContent } from '@tiptap/react';

export type AiChatAddMenuReferenceItem = {
  id: string;
  icon: string;
  label: string;
  name: string;
  description: string | null;
  tagContent: JSONContent[];
};
