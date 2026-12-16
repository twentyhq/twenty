import { GIN_COMPATIBLE_FIELD_TYPES } from 'twenty-shared/constants';

import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const INDEX_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [],
  registryToolNames: [],
  instructions: `The form creates a database index on one object, to speed up the queries that filter or sort its records. The form context has the object, the type of its fields and its existing indexes.

Choose the fields from the query the person describes. Their order is the column order of the index: put the fields compared for equality first, then the one used for a range or a sort. Pick as few as the query needs, since each index slows down every write.

Use BTREE unless the query looks inside a multi-select, array or JSON field, which needs GIN. A GIN index takes only fields of these types: ${[...GIN_COMPATIBLE_FIELD_TYPES].join(', ')}.

An index also serves the queries on its first fields alone. When an existing index already covers the request, say so instead of filling the form. When the person names no query, ask which list, filter or sort is slow.`,
};
