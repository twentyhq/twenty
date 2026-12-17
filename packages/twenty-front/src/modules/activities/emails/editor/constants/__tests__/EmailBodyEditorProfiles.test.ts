import { Editor, getSchema } from '@tiptap/core';
import {
  buildEmailDocumentSchema,
  EMAIL_DOCUMENT_SURFACES,
} from 'twenty-shared/utils';

import { CAMPAIGN_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/CampaignBodyEditorProfile';
import { INLINE_EMAIL_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/InlineEmailBodyEditorProfile';
import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';
import { buildAdvancedTextEditorExtensions } from '@/advanced-text-editor/utils/buildAdvancedTextEditorExtensions';
import { WORKFLOW_EMAIL_BODY_EDITOR_PROFILE } from '@/workflow/workflow-steps/workflow-actions/constants/WorkflowEmailBodyEditorProfile';

const buildProfileExtensions = (profile: AdvancedTextEditorProfile) =>
  buildAdvancedTextEditorExtensions({
    profile,
    context: {},
    placeholder: undefined,
    readonly: false,
  });

const getBlockNodeTypes = (profile: AdvancedTextEditorProfile): string[] =>
  Object.values(getSchema(buildProfileExtensions(profile)).nodes)
    .filter((nodeType) => nodeType.spec.group?.split(' ').includes('block'))
    .map((nodeType) => nodeType.name);

const EMAIL_BODY_EDITOR_PROFILES = [
  ['inline', INLINE_EMAIL_BODY_EDITOR_PROFILE, 'message'],
  ['campaign', CAMPAIGN_BODY_EDITOR_PROFILE, 'designed'],
  ['workflow', WORKFLOW_EMAIL_BODY_EDITOR_PROFILE, 'designed'],
] as const;

const paragraph = (text: string) => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

const TABLE_AND_CHECKLIST_DOCUMENT = {
  type: 'doc',
  content: [
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            { type: 'tableHeader', content: [paragraph('Plan')] },
            { type: 'tableHeader', content: [paragraph('Seats')] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [paragraph('Pro')] },
            { type: 'tableCell', content: [paragraph('12')] },
          ],
        },
      ],
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [paragraph('Kickoff')],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [paragraph('Import')],
        },
      ],
    },
  ],
};

describe('email body editor profiles', () => {
  it.each(EMAIL_BODY_EDITOR_PROFILES)(
    'the %s editor offers only blocks its %s surface accepts',
    (_name, profile, surface) => {
      expect(profile.emailSurface).toBe(surface);

      const surfaceBlockNodeTypes: readonly string[] =
        EMAIL_DOCUMENT_SURFACES[surface].blockNodeTypes;

      expect(
        getBlockNodeTypes(profile).filter(
          (nodeType) => !surfaceBlockNodeTypes.includes(nodeType),
        ),
      ).toEqual([]);
    },
  );

  it.each(EMAIL_BODY_EDITOR_PROFILES)(
    'the %s editor keeps tables and checklists',
    (_name, profile, surface) => {
      const editor = new Editor({
        extensions: buildProfileExtensions(profile),
        content: TABLE_AND_CHECKLIST_DOCUMENT,
      });
      const editorDocument = editor.getJSON();

      editor.destroy();

      expect(editorDocument.content?.map(({ type }) => type)).toEqual([
        'table',
        'taskList',
      ]);
      expect(
        buildEmailDocumentSchema(surface).safeParse(editorDocument).success,
      ).toBe(true);
    },
  );
});
