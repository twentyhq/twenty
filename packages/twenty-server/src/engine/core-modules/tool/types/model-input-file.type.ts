export type ModelInputFile = {
  url: string;
  filename: string;
  mediaType: string;
  // Only used when the file is passed on as text (MCP), chat attaches the whole file
  textOffset?: number;
};
