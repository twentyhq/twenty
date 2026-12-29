import { type RecordAvatarGlyph } from 'src/engine/core-modules/record-crud/types/record-avatar-glyph.type';

export type RecordAvatar = RecordAvatarGlyph & { url: string | null };
