import { isValidOutboundHostPattern } from '@/utils/url/isValidOutboundHostPattern';

describe('isValidOutboundHostPattern', () => {
  it.each(['api.recall.ai', 'us-west-2.recall.ai', '*.recall.ai'])(
    'accepts %s',
    (pattern) => {
      expect(isValidOutboundHostPattern(pattern)).toBe(true);
    },
  );

  it.each([
    'localhost',
    '127.0.0.1',
    '10.0.0.1',
    'API.recall.ai',
    'https://api.recall.ai',
    'api.recall.ai/v1',
    'api.recall.ai:443',
    '*',
    '*.ai.*',
    'recall',
    '',
  ])('refuses %s', (pattern) => {
    expect(isValidOutboundHostPattern(pattern)).toBe(false);
  });
});
