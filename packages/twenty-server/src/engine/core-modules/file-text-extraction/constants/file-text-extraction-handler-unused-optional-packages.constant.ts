// pdfjs only needs canvas and path2d to render pages, and unzipper only needs the S3 SDK to open archives from S3
export const FILE_TEXT_EXTRACTION_HANDLER_UNUSED_OPTIONAL_PACKAGES = [
  'canvas',
  'path2d',
  '@aws-sdk/client-s3',
];
