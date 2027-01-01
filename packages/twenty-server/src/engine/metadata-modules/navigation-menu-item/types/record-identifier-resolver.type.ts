import { type RecordIdentifierDTO } from 'src/engine/metadata-modules/navigation-menu-item/dtos/record-identifier.dto';

export type RecordIdentifierResolver = {
  readonly objectNameSingular: string;
  readonly selectColumns: readonly string[];
  resolve: (args: {
    workspaceId: string;
    userWorkspaceId: string | undefined;
    record: { id: string };
  }) => Promise<RecordIdentifierDTO | null>;
};
