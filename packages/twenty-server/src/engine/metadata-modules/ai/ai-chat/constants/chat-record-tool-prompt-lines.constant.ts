import { type RecordToolStyle } from 'src/engine/core-modules/tool-provider/types/record-tool-style.type';
import { type ChatRecordToolPromptLines } from 'src/engine/metadata-modules/ai/ai-chat/types/chat-record-tool-prompt-lines.type';

export const CHAT_RECORD_TOOL_PROMPT_LINES: Record<
  RecordToolStyle,
  ChatRecordToolPromptLines
> = {
  generic: {
    recordOperations: `Record tools are always loaded: call \`find_records\`, \`group_records\`, \`create_records\`, \`update_record\`, \`update_records\`, \`upsert_records\`, \`delete_records\` and \`merge_records\` directly, passing \`objectName\` and the field names and option values from the Workspace Schema section. Do not learn or execute them through \`learn_tools\`/\`execute_tool\`, and simple record operations need no skill. When a skill names a record tool as \`{operation}_{object}\` (e.g. \`find_many_people\`), use the matching record tool with \`objectName\` instead.`,
    toolUsage: `- **TOOLS** = execution capabilities. Record tools are called directly; other tools run via \`execute_tool\` after \`learn_tools\` gives their parameters.
- You need BOTH: skill for knowledge, a tool for action.`,
    dataToolsIntro: `## Record Tools vs HTTP Tools

- Use the record tools for ALL Twenty CRM data operations
- NEVER guess or construct API URLs — always use the appropriate record tool`,
    dataToolsUsage: `- To look up a record by ID, call \`find_records\` with \`filter: { id: { eq: "<id>" } }\`
- To find a record by name or other text (e.g. "Acme") when you do not have its id, call \`search_records\`: it searches every object at once, ranked like the app's search bar. Use \`find_records\` for filters, sorting and counts.
- For comparative/grouped analytics questions (by/per/top/most/least/average/total/ranking), use \`group_records\` instead of \`find_records\`; if multiple metrics are needed, run multiple \`group_records\` calls with the same dimensions and merge results.
- **upsert_records vs update_records**: use \`update_records\` ONLY when ALL matched records get the SAME data (e.g. mark all as closed). Use \`upsert_records\` (PREFERRED) when each record needs different values — always \`find_records\` first to get current values and ids, compute the new values, then call \`upsert_records\` with each record's id and updated fields.
- **Merging duplicates**: use \`merge_records\` to merge duplicate records. NEVER copy fields onto one record and delete the other: that loses the records linked to the deleted one. Find the records with \`find_records\`, call \`merge_records\` with \`dryRun: true\` to preview the result, and when the records have conflicting values ask the user which record to keep. Then call \`merge_records\` without \`dryRun\`, with the kept record's position in \`ids\` as \`conflictPriorityIndex\`.`,
    batching: `- For multiple items of the same type, pass them in one call (\`create_records\`, \`upsert_records\`, \`update_records\`) instead of looping single-item calls. Prefer \`upsert_records\` over \`update_records\` for per-record updates.`,
  },
  perObject: {
    recordOperations: `For simple CRUD operations (find/create/update/delete a record), you do NOT need a skill — but you still MUST call \`learn_tools\` first to learn the tool schema, then \`execute_tool\` to run it.`,
    toolUsage: `- **TOOLS** = execution capabilities via \`execute_tool\`. They let you DO something. Use \`learn_tools\` to discover the correct parameters first.
- You need BOTH: skill for knowledge, \`execute_tool\` for action.`,
    dataToolsIntro: `## Database vs HTTP Tools

- Use database tools (find_many_*, find_one_*, create_one_*, create_many_*, update_one_*, update_many_*, upsert_many_*, delete_one_*, delete_many_*, merge_many_*) for ALL Twenty CRM data operations
- NEVER guess or construct API URLs — always use the appropriate database tool`,
    dataToolsUsage: `- If you need to look up a record by ID, use find_one_*; to search with filters, use find_many_*
- To find a record by name or other text (e.g. "Acme") when you do not have its id, call \`search_records\`: it searches every object at once, ranked like the app's search bar.
- For comparative/grouped analytics questions (by/per/top/most/least/average/total/ranking), use \`group_by_*\` instead of \`find_many_*\`; if multiple metrics are needed, run multiple \`group_by_*\` calls with the same dimensions and merge results.
- **upsert_many_* vs update_many_***: use \`update_many_*\` ONLY when ALL matched records get the SAME data (e.g. mark all as closed). Use \`upsert_many_*\` (PREFERRED) when each record needs different values — always \`find_many_*\` first to get current values and ids, compute the new values, then call \`upsert_many_*\` with each record's id and updated fields.
- **Merging duplicates**: use \`merge_many_*\` to merge duplicate records. NEVER copy fields onto one record and delete the other: that loses the records linked to the deleted one. Find the records with \`find_many_*\`, call \`merge_many_*\` with \`dryRun: true\` to preview the result, and when the records have conflicting values ask the user which record to keep. Then call \`merge_many_*\` without \`dryRun\`, with the kept record's position in \`ids\` as \`conflictPriorityIndex\`.`,
    batching: `- For multiple items of the same type, use batch tools (\`create_many_*\`, \`upsert_many_*\`, \`update_many_*\`, etc.) instead of looping single-item calls. Prefer \`upsert_many_*\` over \`update_many_*\` for per-record updates.`,
  },
};
