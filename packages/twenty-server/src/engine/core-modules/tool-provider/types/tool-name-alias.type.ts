export type ToolArguments = Record<string, unknown>;

export type ToolNameAlias =
  | string
  | {
      toolName: string;
      toToolArguments: (toolArguments: ToolArguments) => ToolArguments;
    };
