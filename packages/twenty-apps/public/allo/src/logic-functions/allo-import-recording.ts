import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloImportRecordingHandler } from 'src/logic-functions/handlers/allo-import-recording-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-import-recording',
  description:
    'Imports the audio of one Allo call recording into its Call Recording in Twenty.',
  timeoutSeconds: 900,
  handler: alloImportRecordingHandler,
});
