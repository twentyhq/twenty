import { type CoreClientContent } from 'twenty-client-sdk/generate';

export type SdkClientArchiveContent = Exclude<CoreClientContent, 'full'>;
