// The server types an uploaded file by its extension, so the name has to agree with the type Google Chat declared
export const buildGoogleChatAttachmentUploadFileName = ({
  fileName,
  extensions,
}: {
  fileName: string;
  extensions: readonly string[];
}): string => {
  const lowerCaseFileName = fileName.toLowerCase();

  return extensions.some((extension) =>
    lowerCaseFileName.endsWith(`.${extension}`),
  )
    ? fileName
    : `${fileName}.${extensions[0]}`;
};
