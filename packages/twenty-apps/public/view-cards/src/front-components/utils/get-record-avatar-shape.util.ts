import { type AvatarShape } from 'twenty-ui/primitives/data-display';

// People are drawn round and everything else square, as record chips are in Twenty
export const getRecordAvatarShape = (
  objectNameSingular: string,
): AvatarShape =>
  objectNameSingular === 'person' || objectNameSingular === 'workspaceMember'
    ? 'circle'
    : 'square';
