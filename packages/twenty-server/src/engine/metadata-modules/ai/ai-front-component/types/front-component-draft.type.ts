import { type FrontComponentDraftInput } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft-input.type';

export type FrontComponentDraft = FrontComponentDraftInput & {
  id: string;
  applicationId: string;
  expiresAt: number;
  // Unset for drafts made over MCP, which have no chat to bind approval to
  threadId?: string;
  userWorkspaceId: string;
  entrySource: string;
  componentName: string;
  hasSdkClientImport: boolean;
  objectNamePlural: string;
  objectMetadataId?: string;
  compiledSource: string;
  checksum: string;
  dependencyRevision?: string;
  previewError?: string;
  isSuperseded?: boolean;
  isPublicationStarted?: boolean;
  publishedComponentId?: string;
};
