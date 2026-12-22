import { type AvatarMetadata } from 'twenty-shared/types';

import { type FileInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/file-item.type';

export type AvatarFieldInput = Partial<
  Record<Exclude<keyof AvatarMetadata, 'files'>, string | null>
> & {
  files?: FileInput[] | null;
};
