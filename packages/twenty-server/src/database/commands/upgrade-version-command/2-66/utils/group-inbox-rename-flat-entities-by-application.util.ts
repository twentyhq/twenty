import { type InboxRenameFlatEntitiesToUpdate } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-flat-entities-to-update.type';

export const groupInboxRenameFlatEntitiesByApplication = (
  flatEntitiesToUpdate: InboxRenameFlatEntitiesToUpdate,
): {
  applicationUniversalIdentifier: string;
  flatEntitiesToUpdate: InboxRenameFlatEntitiesToUpdate;
}[] => {
  const applicationUniversalIdentifiers = new Set(
    [
      ...flatEntitiesToUpdate.objectMetadata,
      ...flatEntitiesToUpdate.fieldMetadata,
      ...flatEntitiesToUpdate.commandMenuItem,
    ].map(
      ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
    ),
  );

  return [...applicationUniversalIdentifiers].map(
    (applicationUniversalIdentifier) => {
      const isOwnedByApplication = (flatEntity: {
        applicationUniversalIdentifier: string;
      }) =>
        flatEntity.applicationUniversalIdentifier ===
        applicationUniversalIdentifier;

      return {
        applicationUniversalIdentifier,
        flatEntitiesToUpdate: {
          objectMetadata:
            flatEntitiesToUpdate.objectMetadata.filter(isOwnedByApplication),
          fieldMetadata:
            flatEntitiesToUpdate.fieldMetadata.filter(isOwnedByApplication),
          commandMenuItem:
            flatEntitiesToUpdate.commandMenuItem.filter(isOwnedByApplication),
        },
      };
    },
  );
};
