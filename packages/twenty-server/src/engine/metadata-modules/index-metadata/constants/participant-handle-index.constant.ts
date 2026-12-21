// Imported handles can exceed PostgreSQL's B-tree key limit. Keep the full value on the row.
export const MAX_INDEXED_HANDLE_BYTES = 2048;
export const PARTICIPANT_HANDLE_INDEX_WHERE_CLAUSE = `octet_length(LOWER("handle")) <= ${MAX_INDEXED_HANDLE_BYTES}`;
