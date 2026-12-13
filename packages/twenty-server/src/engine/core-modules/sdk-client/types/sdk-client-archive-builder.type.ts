import { type SdkClientArchiveContent } from 'src/engine/core-modules/sdk-client/types/sdk-client-archive-content.type';

export type SdkClientArchiveBuilder = {
  buildArchive: (params: {
    workspaceId: string;
    schema: string;
    content: SdkClientArchiveContent;
  }) => Promise<Buffer>;
};
