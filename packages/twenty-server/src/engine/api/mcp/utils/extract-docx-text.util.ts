export const extractDocxText = async (fileBytes: Buffer): Promise<string> => {
  const { extractRawText } = await import('mammoth');

  const { value } = await extractRawText({ buffer: fileBytes });

  return value.trim();
};
