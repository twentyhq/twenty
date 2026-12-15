import { EngineComponentKey } from '~/generated-metadata/graphql';

export const RECORD_LIST_ROW_PINNED_COMMAND_ENGINE_COMPONENT_KEYS =
  new Set<EngineComponentKey>([
    EngineComponentKey.MARK_AI_CHAT_AS_DONE,
    EngineComponentKey.REOPEN_AI_CHAT,
    EngineComponentKey.SNOOZE_AI_CHAT,
  ]);
