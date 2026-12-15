import { type INBOX_OBJECT_NAMES_BY_LEGACY_NAME } from 'src/database/commands/agent-history/inbox-object-names-by-legacy-name.constant';

export type LegacyInboxObjectName =
  keyof typeof INBOX_OBJECT_NAMES_BY_LEGACY_NAME;
