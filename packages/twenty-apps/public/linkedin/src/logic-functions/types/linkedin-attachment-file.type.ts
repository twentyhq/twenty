export type LinkedinAttachmentFile = {
  // Identifies the source file, so its copy on a person is created once
  sourceKey: string;
  filename: string;
  content: Buffer;
};
