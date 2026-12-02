import {
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { WORKSPACE_SETUP_ALTERNATIVE_SYSTEM_PROMPT } from 'src/engine/metadata-modules/ai/ai-chat/constants/workspace-setup-alternative-system-prompt.constant';
import { WORKSPACE_SETUP_SYSTEM_PROMPT } from 'src/engine/metadata-modules/ai/ai-chat/constants/workspace-setup-system-prompt.constant';
import { buildFullSystemPrompt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-full-system-prompt.util';
import { type ReferencedSkill } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-referenced-skills-section.util';

const WORKSPACE_INSTRUCTIONS_DOCUMENT = JSON.stringify({
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [{ type: 'text', text: 'Always answer in bullet points.' }],
    },
  ],
});

const USER_WORKSPACE_ID = 'user-workspace-id';

const USER_CONTEXT = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  jobTitle: 'COO',
  locale: 'fr-FR',
  timezone: 'Europe/Paris',
};

const EVEN_WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea410';
const ODD_WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';

const buildPromptText = (
  ...args: Parameters<typeof buildFullSystemPrompt>
): string => {
  const { sharedSystemPrompt, conversationSystemPrompt } =
    buildFullSystemPrompt(...args);

  return [sharedSystemPrompt, conversationSystemPrompt].join('\n');
};

const buildPrompt = (
  isWorkspaceSetupThread?: boolean,
  workspaceId = EVEN_WORKSPACE_ID,
) =>
  buildPromptText({
    toolCatalog: [],
    skillCatalog: [],
    preloadedTools: [],
    recordToolStyle: 'generic',
    userWorkspaceId: USER_WORKSPACE_ID,
    workspaceInstructions: WORKSPACE_INSTRUCTIONS_DOCUMENT,
    userContext: USER_CONTEXT,
    workspaceId,
    isWorkspaceSetupThread,
  });

const REFERENCED_SKILL: ReferencedSkill = {
  name: 'workflow-building',
  label: 'Workflow building',
  content: JSON.stringify({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Always create a trigger first.' }],
      },
    ],
  }),
};

describe('buildFullSystemPrompt', () => {
  it('only adds component authoring guidance when preview is available', () => {
    const previewTool: ToolIndexEntry = {
      name: PREVIEW_FRONT_COMPONENT_TOOL_NAME,
      label: 'Preview frontend component',
      description: 'Build a sample preview',
      category: ToolCategory.FRONT_COMPONENT,
      executionRef: {
        kind: 'static',
        toolId: PREVIEW_FRONT_COMPONENT_TOOL_NAME,
      },
    };
    const prompt = buildPromptText({
      toolCatalog: [previewTool],
      skillCatalog: [],
      preloadedTools: [],
      recordToolStyle: 'generic',
      userWorkspaceId: USER_WORKSPACE_ID,
      workspaceId: EVEN_WORKSPACE_ID,
    });

    expect(prompt).toContain('## Custom frontend components');
    expect(prompt).toContain('propose_tool_call for publish_front_component');
    expect(prompt).toContain('that exact draftId and checksum');
    expect(buildPrompt(false)).not.toContain('## Custom frontend components');
  });

  it('should inline referenced skills for the configured assistant', () => {
    const assistantDisplayName = 'Scout "CRM"';
    const prompt = buildPromptText({
      toolCatalog: [],
      skillCatalog: [],
      referencedSkills: [REFERENCED_SKILL],
      assistantDisplayName,
      preloadedTools: [],
      recordToolStyle: 'generic',
      userWorkspaceId: USER_WORKSPACE_ID,
      workspaceId: EVEN_WORKSPACE_ID,
    });

    expect(prompt).toContain('## Referenced Skills (already loaded)');
    expect(prompt).toContain('Always create a trigger first.');
    expect(prompt).toContain(
      `Your display name in this workspace is ${JSON.stringify(assistantDisplayName)}.`,
    );
  });

  it('should omit the referenced skills section when nothing is referenced', () => {
    expect(buildPrompt(false)).not.toContain('## Referenced Skills');
  });

  it('should keep the standard composition for regular threads', () => {
    const prompt = buildPrompt(false);

    expect(prompt).toContain(
      'You are a helpful AI assistant integrated into Twenty',
    );
    expect(prompt).toContain('A <browsing_context> tag may appear');
    expect(prompt).toContain('## Workspace Instructions');
    expect(prompt).toContain('Always answer in bullet points.');
    expect(prompt).toContain('Record References - IMPORTANT');
    expect(prompt).toContain('## User Context');
    expect(prompt).not.toContain(
      'kicking off the setup of this brand-new workspace',
    );
  });

  it('should swap in the workspace setup prompt for setup threads', () => {
    const prompt = buildPrompt(true);

    expect(prompt).toContain(
      'kicking off the setup of this brand-new workspace',
    );
    expect(prompt).toContain('## How every reply ends');
    expect(prompt).toContain('Record References - IMPORTANT');
    expect(prompt).toContain('## User Context');
    expect(prompt).toContain('Job title: COO');
    expect(prompt).not.toContain(
      'You are a helpful AI assistant integrated into Twenty',
    );
    expect(prompt).not.toContain('A <browsing_context> tag may appear');
  });

  it('should pick the setup prompt variant from the workspace id', () => {
    expect(buildPrompt(true, EVEN_WORKSPACE_ID)).toContain(
      WORKSPACE_SETUP_SYSTEM_PROMPT,
    );
    expect(buildPrompt(true, ODD_WORKSPACE_ID)).toContain(
      WORKSPACE_SETUP_ALTERNATIVE_SYSTEM_PROMPT,
    );
  });

  it('should ignore workspace instructions on setup threads', () => {
    const prompt = buildPrompt(true);

    expect(prompt).not.toContain('## Workspace Instructions');
    expect(prompt).not.toContain('Always answer in bullet points.');
  });

  it('should explain attaching the conversation to records only where the tool is offered', () => {
    const buildPromptWithAttachment = (
      canAttachConversationToRecords: boolean,
    ) =>
      buildPromptText({
        toolCatalog: [],
        skillCatalog: [],
        preloadedTools: [],
        recordToolStyle: 'generic',
        userWorkspaceId: USER_WORKSPACE_ID,
        workspaceId: EVEN_WORKSPACE_ID,
        canAttachConversationToRecords,
      });

    expect(buildPromptWithAttachment(true)).toContain(
      '## Attaching this conversation to records',
    );
    expect(buildPromptWithAttachment(false)).not.toContain(
      'attach_conversation_to_records',
    );
    expect(buildPrompt(false)).not.toContain('attach_conversation_to_records');
  });

  it('should keep everything specific to a member or a day out of the shared prompt', () => {
    const buildForUser = (firstName: string) =>
      buildFullSystemPrompt({
        toolCatalog: [],
        skillCatalog: [],
        referencedSkills: [REFERENCED_SKILL],
        preloadedTools: [],
        recordToolStyle: 'generic',
        userWorkspaceId: `${firstName}-user-workspace-id`,
        workspaceInstructions: WORKSPACE_INSTRUCTIONS_DOCUMENT,
        userContext: { ...USER_CONTEXT, firstName },
        workspaceId: EVEN_WORKSPACE_ID,
      });

    const adaPrompt = buildForUser('Ada');
    const gracePrompt = buildForUser('Grace');

    expect(adaPrompt.sharedSystemPrompt).toBe(gracePrompt.sharedSystemPrompt);
    expect(adaPrompt.sharedSystemPrompt).toContain(
      'Always answer in bullet points.',
    );
    expect(adaPrompt.sharedSystemPrompt).not.toContain('Current date');
    expect(adaPrompt.conversationSystemPrompt).toContain('User: Ada Lovelace');
    expect(adaPrompt.conversationSystemPrompt).not.toContain('Grace');
    expect(adaPrompt.conversationSystemPrompt).toContain('Current date');
    expect(adaPrompt.conversationSystemPrompt).toContain(
      'Always create a trigger first.',
    );
  });

  it('should put the workspace schema in the shared prompt', () => {
    const { sharedSystemPrompt, conversationSystemPrompt } =
      buildFullSystemPrompt({
        toolCatalog: [],
        skillCatalog: [],
        preloadedTools: [],
        recordToolStyle: 'generic',
        userWorkspaceId: USER_WORKSPACE_ID,
        workspaceId: EVEN_WORKSPACE_ID,
        workspaceSchema: [
          {
            nameSingular: 'company',
            labelPlural: 'Companies',
            isSystem: false,
            fields: [],
          },
        ],
      });

    expect(sharedSystemPrompt).toContain('## Workspace Schema');
    expect(sharedSystemPrompt).toContain('- company (Companies)');
    expect(conversationSystemPrompt).not.toContain('## Workspace Schema');
  });

  it('should match the record tool guidance and catalog to the record tool style', () => {
    const findManyPeopleTool: ToolIndexEntry = {
      name: 'find_many_people',
      label: 'Find people',
      description: 'Find people',
      category: ToolCategory.DATABASE_CRUD,
      objectName: 'person',
      operation: 'find_many',
      executionRef: {
        kind: 'database_crud',
        objectNameSingular: 'person',
        operation: 'find_many',
      },
    };
    const buildForStyle = (recordToolStyle: 'generic' | 'perObject') =>
      buildPromptText({
        toolCatalog: [findManyPeopleTool],
        skillCatalog: [],
        preloadedTools: [],
        recordToolStyle,
        userWorkspaceId: USER_WORKSPACE_ID,
        workspaceId: EVEN_WORKSPACE_ID,
      });

    const genericPrompt = buildForStyle('generic');
    const perObjectPrompt = buildForStyle('perObject');

    expect(genericPrompt).toContain('Record tools are always loaded');
    expect(genericPrompt).not.toContain('`find_many_{object}`');
    expect(perObjectPrompt).toContain(
      'you still MUST call `learn_tools` first to learn the tool schema',
    );
    expect(perObjectPrompt).not.toContain('Record tools are always loaded');
    expect(perObjectPrompt).toContain('`find_many_{object}`');
  });

  it('should end by scoping actions to the current participant', () => {
    expect(buildPrompt(false)).toMatch(
      /\n\nThis conversation can have multiple participants\. .*workspace membership user-workspace-id;.*$/,
    );
  });
});
