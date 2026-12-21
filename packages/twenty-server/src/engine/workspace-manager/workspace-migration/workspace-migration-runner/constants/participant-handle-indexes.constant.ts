import { type WorkspaceSchemaIndexDefinition } from 'src/engine/twenty-orm/workspace-schema-manager/types/workspace-schema-index-definition.type';

// Rematching only tests equality. Hash keys stay bounded even for long app-defined handles.
export const PARTICIPANT_HANDLE_INDEXES = [
  'messageParticipant',
  'calendarEventParticipant',
].map((tableName) => ({
  tableName,
  index: {
    name: `IDX_${tableName}_lower_handle`,
    columns: [{ lower: 'handle' }],
    type: 'HASH',
  } satisfies WorkspaceSchemaIndexDefinition,
}));
