import { AUTO_SELECT_MODEL_ID_BY_TIER } from 'twenty-shared/ai';

// A tier, not a model: the workspace still picks the model, and its AI data policy applies
export const AGENT_CHAT_MODEL_ID = AUTO_SELECT_MODEL_ID_BY_TIER.fast;
