export type McpAppResourceMeta = {
  ui: {
    csp?: {
      connectDomains?: string[];
      resourceDomains?: string[];
    };
    permissions?: {
      clipboardWrite?: Record<string, never>;
    };
    prefersBorder?: boolean;
  };
};
