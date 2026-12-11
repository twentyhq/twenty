import { getSchema } from '@tiptap/core';
import { EMAIL_DOCUMENT_SURFACES } from 'twenty-shared/utils';

import { CAMPAIGN_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/CampaignBodyEditorProfile';
import { INLINE_EMAIL_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/InlineEmailBodyEditorProfile';
import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';
import { buildAdvancedTextEditorExtensions } from '@/advanced-text-editor/utils/buildAdvancedTextEditorExtensions';
import { WORKFLOW_EMAIL_BODY_EDITOR_PROFILE } from '@/workflow/workflow-steps/workflow-actions/constants/WorkflowEmailBodyEditorProfile';

const getBlockNodeTypes = (profile: AdvancedTextEditorProfile): string[] =>
  Object.values(
    getSchema(
      buildAdvancedTextEditorExtensions({
        profile,
        context: {},
        placeholder: undefined,
        readonly: false,
      }),
    ).nodes,
  )
    .filter((nodeType) => nodeType.spec.group?.split(' ').includes('block'))
    .map((nodeType) => nodeType.name);

describe('email body editor profiles', () => {
  it.each([
    ['inline', INLINE_EMAIL_BODY_EDITOR_PROFILE, 'message'],
    ['campaign', CAMPAIGN_BODY_EDITOR_PROFILE, 'designed'],
    ['workflow', WORKFLOW_EMAIL_BODY_EDITOR_PROFILE, 'designed'],
  ] as const)(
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
});
