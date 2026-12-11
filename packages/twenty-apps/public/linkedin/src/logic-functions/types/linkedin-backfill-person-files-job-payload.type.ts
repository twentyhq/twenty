export type LinkedinBackfillPersonFilesJobPayload = {
  // Files attached later already got their person copy when imported
  importedBefore: string;
  cursor?: string;
  pageIndex: number;
};
