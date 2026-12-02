import { type RecordToolStyle } from 'src/engine/core-modules/tool-provider/types/record-tool-style.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type UserContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { type ReferencedSkill } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-referenced-skills-section.util';
import { type UploadedFileReference } from 'src/engine/metadata-modules/ai/ai-chat/types/uploaded-file-reference.type';
import { type WorkspaceSchemaObject } from 'src/engine/metadata-modules/ai/ai-chat/types/workspace-schema-object.type';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

export type BuildSystemPromptArguments = {
  assistantDisplayName?: string;
  toolCatalog: ToolIndexEntry[];
  skillCatalog: FlatSkill[];
  referencedSkills?: ReferencedSkill[];
  preloadedTools: string[];
  recordToolStyle: RecordToolStyle;
  uploadedFilesContext?: {
    uploadedFiles: UploadedFileReference[];
    codeInterpreterFiles: UploadedFileReference[];
  };
  workspaceInstructions?: string;
  workspaceSchema?: WorkspaceSchemaObject[];
  userContext?: UserContext;
  userWorkspaceId: string;
  workspaceId: string;
  isWorkspaceSetupThread?: boolean;
  canAttachConversationToRecords?: boolean;
};
