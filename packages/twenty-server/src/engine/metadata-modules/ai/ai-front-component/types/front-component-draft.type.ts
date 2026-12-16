import { type FrontComponentDraftOrigin } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft-origin.type';
import { type FrontComponentDraftInput } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft-input.type';

export type FrontComponentDraft = FrontComponentDraftInput &
  FrontComponentDraftOrigin & {
    id: string;
    applicationId: string;
    expiresAt: number;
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
