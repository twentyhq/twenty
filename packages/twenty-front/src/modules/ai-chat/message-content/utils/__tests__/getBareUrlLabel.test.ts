import { getBareUrlLabel } from '@/ai-chat/message-content/utils/getBareUrlLabel';

describe('getBareUrlLabel', () => {
  it.each([
    [
      'https://www.linkedin.com/in/sarah-johnson/?originalSubdomain=uk',
      'linkedin.com/in/sarah-johnson',
    ],
    ['https://www.acme.com/', 'acme.com'],
    ['http://docs.acme.com/guide#setup', 'docs.acme.com/guide'],
    ['http://localhost:3000/docs', 'localhost:3000/docs'],
  ])('should shorten %s', (url, expected) => {
    expect(getBareUrlLabel(url)).toBe(expected);
  });
});
