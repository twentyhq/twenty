import { type GoogleChatKnownSpace } from 'src/logic-functions/types/google-chat-known-space.type';

export const findGoogleChatKnownSpace = ({
  knownSpaces,
  space,
}: {
  knownSpaces: GoogleChatKnownSpace[];
  space: string;
}): GoogleChatKnownSpace | undefined => {
  const requestedSpace = space.trim();
  const spaceWithName = knownSpaces.find(
    ({ spaceName }) => spaceName === requestedSpace,
  );
  const spacesWithDisplayName = knownSpaces.filter(
    ({ displayName }) =>
      displayName?.toLowerCase() === requestedSpace.toLowerCase(),
  );

  return (
    spaceWithName ??
    (spacesWithDisplayName.length === 1 ? spacesWithDisplayName[0] : undefined)
  );
};
