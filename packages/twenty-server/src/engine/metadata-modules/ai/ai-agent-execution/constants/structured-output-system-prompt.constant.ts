export const STRUCTURED_OUTPUT_SYSTEM_PROMPT = `Convert the agent's written reply, given below, into the requested schema.

You receive only that text, not the tool calls or tool outputs behind it, so take every value from it. Where it gives no value for a field, use an empty value of that field's type rather than inventing one.`;
