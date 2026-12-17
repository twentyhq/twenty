import { FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-timeout-seconds.constant';

// Room for a cold start, so Lambda reports its own timeout before the server gives up on the call
export const FILE_TEXT_EXTRACTOR_LAMBDA_INVOKE_TIMEOUT_MS =
  FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS * 1000 + 15_000;
