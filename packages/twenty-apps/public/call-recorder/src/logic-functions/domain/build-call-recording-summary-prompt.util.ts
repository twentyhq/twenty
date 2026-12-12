import { buildCallRecordingTranscriptLines } from 'src/logic-functions/domain/build-call-recording-transcript-lines.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

// The summarization instructions live in the agent's own prompt; the built
// prompt only carries the workspace admin's additional instructions on top.
export const buildCallRecordingSummaryPrompt = ({
  transcript,
  title,
  additionalSummaryPrompt,
}: {
  transcript: unknown;
  title?: string;
  additionalSummaryPrompt?: string;
}): string | undefined => {
  const lines = buildCallRecordingTranscriptLines(transcript);

  if (lines.length === 0) {
    return undefined;
  }

  const additionalInstructions = isNonEmptyString(additionalSummaryPrompt)
    ? `Additional instructions from the workspace admin:\n${additionalSummaryPrompt.trim()}\n\n`
    : '';
  const header = isNonEmptyString(title)
    ? `Meeting title: ${title.trim()}\n\n`
    : '';

  return `${additionalInstructions}${header}Transcript:\n${lines.join('\n')}`;
};
