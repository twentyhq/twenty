export type FileTextExtractionSource =
  | { type: 'presignedUrl'; presignedUrl: string }
  | { type: 'inline'; base64Content: string };
