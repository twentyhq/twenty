import {
  ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME,
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { AI_CHAT_INSTRUCTION_SECTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-instruction-sections.constant';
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

const WORKSPACE_MEMBER_ID = 'workspace-member-id';

const USER_CONTEXT = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  jobTitle: 'COO',
  locale: 'fr-FR',
  timezone: 'Europe/Paris',
};

const buildPromptText = (
  ...args: Parameters<typeof buildFullSystemPrompt>
): string => {
  const { sharedSystemPrompt, conversationSystemPrompt } =
    buildFullSystemPrompt(...args);

  return [sharedSystemPrompt, conversationSystemPrompt].join('\n');
};

const buildPrompt = () =>
  buildPromptText({
    instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
    toolCatalog: [],
    skillCatalog: [],
    preloadedTools: [],
    workspaceMemberId: WORKSPACE_MEMBER_ID,
    workspaceInstructions: WORKSPACE_INSTRUCTIONS_DOCUMENT,
    userContext: USER_CONTEXT,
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
  it('gives complete ranges before asking about optional presentation', () => {
    const prompt = buildPrompt();

    expect(prompt).toContain('give every range as a filter in chat');
    expect(prompt).toContain('which range contains each boundary');
    expect(prompt).toContain(
      'Save views or change records only when requested',
    );
  });

  it('distinguishes reversible edits from deletion approval without loading a skill', () => {
    const prompt = buildPrompt();

    expect(prompt).toContain('clearly requested reversible edits');
    expect(prompt).toContain('match each ID to its own previous value');
    expect(prompt).toContain('skip conflicting records');
    expect(prompt).toContain('check linked records');
    expect(prompt).toContain('only after execution is verified');
    expect(prompt).toContain('Wait for explicit approval of that selection');
  });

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
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
    });

    expect(prompt).toContain('## Custom frontend components');
    expect(prompt).toContain('propose_tool_call for publish_front_component');
    expect(prompt).toContain('that exact draftId and checksum');
    expect(buildPrompt()).not.toContain('## Custom frontend components');
  });

  it('should inline referenced skills for the configured assistant', () => {
    const assistantDisplayName = 'Scout "CRM"';
    const prompt = buildPromptText({
      toolCatalog: [],
      skillCatalog: [],
      referencedSkills: [REFERENCED_SKILL],
      assistantDisplayName,
      preloadedTools: [],
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
    });

    expect(prompt).toContain('## Referenced Skills (already loaded)');
    expect(prompt).toContain('Always create a trigger first.');
    expect(prompt).toContain(
      `Your display name in this workspace is ${JSON.stringify(assistantDisplayName)}.`,
    );
  });

  it('should omit the referenced skills section when nothing is referenced', () => {
    expect(buildPrompt()).not.toContain('## Referenced Skills');
  });

  it('should keep the standard composition for regular threads', () => {
    const prompt = buildPrompt();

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

  it('should put the thread instructions it is given in place of the standard ones', () => {
    const prompt = buildPromptText({
      instructionSections: [
        { title: 'Setup', content: 'Set this workspace up.' },
      ],
      toolCatalog: [],
      skillCatalog: [],
      preloadedTools: [],
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      userContext: USER_CONTEXT,
    });

    expect(prompt).toMatch(/^Your display name .*\nSet this workspace up\.\n/);
    expect(prompt).toContain('Record References - IMPORTANT');
    expect(prompt).toContain('Job title: COO');
    expect(prompt).not.toContain(
      'You are a helpful AI assistant integrated into Twenty',
    );
    expect(prompt).not.toContain('## Workspace Instructions');
  });

  it('should explain attaching the conversation to records only where the tool is offered', () => {
    const attachTool: ToolIndexEntry = {
      name: ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME,
      label: 'Attach conversation to records',
      description: 'Attach this conversation to records',
      category: ToolCategory.ACTION,
      executionRef: {
        kind: 'static',
        toolId: ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME,
      },
    };
    const prompt = buildPromptText({
      toolCatalog: [attachTool],
      skillCatalog: [],
      preloadedTools: [],
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
    });

    expect(prompt).toContain('## Attaching this conversation to records');
    expect(buildPrompt()).not.toContain('attach_conversation_to_records');
  });

  it('should keep everything specific to a member or a day out of the shared prompt', () => {
    const buildForUser = (firstName: string) =>
      buildFullSystemPrompt({
        toolCatalog: [],
        skillCatalog: [],
        referencedSkills: [REFERENCED_SKILL],
        preloadedTools: [],
        workspaceMemberId: `${firstName}-workspace-member-id`,
        workspaceInstructions: WORKSPACE_INSTRUCTIONS_DOCUMENT,
        userContext: { ...USER_CONTEXT, firstName },
        instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
      });

    const adaPrompt = buildForUser('Ada');
    const gracePrompt = buildForUser('Grace');

    expect(adaPrompt.sharedSystemPrompt).toBe(gracePrompt.sharedSystemPrompt);
    expect(adaPrompt.sharedSystemPrompt).toContain(
      'Always answer in bullet points.',
    );
    expect(adaPrompt.sharedSystemPrompt).not.toContain('Current date');
    expect(adaPrompt.conversationSystemPrompt).toContain('User: Ada Lovelace');
    expect(adaPrompt.conversationSystemPrompt).toContain(
      'The current request is from workspace member Ada-workspace-member-id',
    );
    expect(adaPrompt.sharedSystemPrompt).not.toContain('workspace-member-id');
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
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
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

  it('should guide toward the generic record tools and leave per-object ones out of the catalog', () => {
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
    const prompt = buildPromptText({
      toolCatalog: [findManyPeopleTool],
      skillCatalog: [],
      preloadedTools: [],
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
    });

    expect(prompt).toContain('Record tools are always loaded');
    expect(prompt).not.toContain('`find_many_{object}`');
  });

  it('should end by scoping actions to the current participant', () => {
    expect(buildPrompt()).toMatch(
      /\n\nThis conversation can have multiple participants\. .*workspace member workspace-member-id, the person "me" and "I" refer to;.*$/,
    );
  });
});
