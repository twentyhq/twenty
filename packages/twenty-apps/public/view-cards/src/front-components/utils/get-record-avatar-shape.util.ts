import { type AvatarShape } from 'twenty-ui/primitives/data-display';

// Matches the avatar shapes of Twenty's record chips
export const getRecordAvatarShape = (
  objectNameSingular: string,
): AvatarShape =>
  objectNameSingular === 'person' || objectNameSingular === 'workspaceMember'
    ? 'circle'
    : 'square';
