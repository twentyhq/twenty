import { type ObjectRecordIdentifier } from '@/object-record/types/ObjectRecordIdentifier';

export const getRecordAvatarDataFromObjectRecordIdentifier = (
  objectRecordIdentifier: ObjectRecordIdentifier,
) => ({
  recordId: objectRecordIdentifier.id,
  name: objectRecordIdentifier.name,
  avatarShape: objectRecordIdentifier.avatarShape ?? 'circle',
  avatarUrl: objectRecordIdentifier.avatarUrl ?? '',
  avatarGlyph: objectRecordIdentifier.avatarGlyph,
});
