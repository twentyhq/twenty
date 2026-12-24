import { type TwentyTranscriptEntry } from 'src/logic-functions/types/twenty-transcript-entry.type';

export type TwentyCallInsights =
  | { transcript: TwentyTranscriptEntry[] }
  | { summary: { blocknote: null; markdown: string } };
