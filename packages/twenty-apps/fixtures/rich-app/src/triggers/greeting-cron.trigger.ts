import { defineTrigger } from 'twenty-sdk/define';

export default defineTrigger({
  universalIdentifier: '6f0c8a52-3b1d-4e7a-9c25-8d4e1f7a2b36',
  logicFunctionUniversalIdentifier: '9d412d9e-2caf-487c-8b66-d1585883dd4e',
  type: 'CRON',
  settings: { pattern: '0 9 * * 1' },
});
