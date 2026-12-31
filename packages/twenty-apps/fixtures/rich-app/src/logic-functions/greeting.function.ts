import { defineLogicFunction } from 'twenty-sdk/define';
import { DEFAULT_NAME, formatGreeting } from '../utils/greeting.util';

const greetingHandler = () => {
  return formatGreeting(DEFAULT_NAME);
};

export default defineLogicFunction({
  universalIdentifier: '9d412d9e-2caf-487c-8b66-d1585883dd4e',
  name: 'greeting-function',
  timeoutSeconds: 5,
  handler: greetingHandler,
  httpRouteTriggerSettings: {
    path: '/greet',
    httpMethod: 'GET',
    isAuthRequired: false,
  },
  triggers: [
    {
      universalIdentifier: '6f0c8a52-3b1d-4e7a-9c25-8d4e1f7a2b36',
      type: 'CRON',
      settings: { pattern: '0 9 * * 1' },
    },
  ],
});
