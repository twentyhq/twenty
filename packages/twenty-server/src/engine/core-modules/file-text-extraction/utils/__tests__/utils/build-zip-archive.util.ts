export const buildZipArchive = async (
  entries: Record<string, string | Buffer>,
): Promise<Buffer> => {
  const { ZipArchive } = await import('archiver');
  const archive = new ZipArchive({ zlib: { level: 1 } });
  const chunks: Buffer[] = [];

  archive.on('data', (chunk: Buffer) => chunks.push(chunk));

  for (const [name, content] of Object.entries(entries)) {
    archive.append(content, { name });
  }

  await new Promise<void>((resolve, reject) => {
    archive.on('end', resolve);
    archive.on('error', reject);
    void archive.finalize();
  });

  return Buffer.concat(chunks);
};
