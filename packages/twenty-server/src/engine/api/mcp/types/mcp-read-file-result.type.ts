export type McpReadFileResult =
  | { success: false; message: string; error: string }
  | {
      success: true;
      kind: 'text';
      message: string;
      text: string;
    }
  | {
      success: true;
      kind: 'image';
      message: string;
      mimeType: string;
      imageBase64: string;
    };
