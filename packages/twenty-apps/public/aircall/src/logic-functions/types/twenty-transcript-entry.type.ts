export type TwentyTranscriptEntry = {
  participant: { name: string | null };
  words: { text: string; start_timestamp: { relative: number } }[];
};
