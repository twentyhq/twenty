import { type AvatarMetadata } from 'twenty-shared/types';

export type RecordAvatarGlyph = Record<
  keyof Omit<AvatarMetadata, 'files'>,
  string | null
>;
