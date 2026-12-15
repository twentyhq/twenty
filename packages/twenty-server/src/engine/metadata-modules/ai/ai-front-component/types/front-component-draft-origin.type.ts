export type FrontComponentDraftOrigin =
  | { threadId: string; mcpApplicationId?: never }
  | { mcpApplicationId: string | null; threadId?: never };
