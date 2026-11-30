import { AUTO_SELECT_MODEL_ID_BY_TIER } from 'twenty-shared/ai';

// Tiers, not models: the workspace maps each tier to a model and its AI data policy still applies.
// The pane favors speed whatever tier the workspace picked for its web chat.
export const AGENT_CHAT_MODEL_ID = AUTO_SELECT_MODEL_ID_BY_TIER.fast;
