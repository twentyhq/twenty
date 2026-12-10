import { type PermissionDeniedTool } from 'src/engine/core-modules/tool-provider/types/permission-denied-tool.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type UserContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { type AgentChatThreadMember } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-member.type';
import { type SystemPromptSection } from 'src/engine/metadata-modules/ai/ai-chat/types/system-prompt-section.type';
import { type ReferencedSkill } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-referenced-skills-section.util';
import { type UploadedFileReference } from 'src/engine/metadata-modules/ai/ai-chat/types/uploaded-file-reference.type';
import { type WorkspaceSchemaObject } from 'src/engine/core-modules/tool-provider/types/workspace-schema-object.type';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

export type BuildSystemPromptArguments = {
  assistantDisplayName?: string;
  instructionSections: SystemPromptSection[];
  toolCatalog: ToolIndexEntry[];
  permissionDeniedTools?: PermissionDeniedTool[];
  skillCatalog: FlatSkill[];
  referencedSkills?: ReferencedSkill[];
  preloadedTools: string[];
  uploadedFilesContext?: {
    uploadedFiles: UploadedFileReference[];
    codeInterpreterFiles: UploadedFileReference[];
  };
  workspaceInstructions?: string;
  workspaceSchema?: WorkspaceSchemaObject[];
  userContext?: UserContext;
  threadMembers?: AgentChatThreadMember[];
  canMentionThreadMembers?: boolean;
  userWorkspaceId: string;
};
