import { sortAppEventsByLabel } from '@/workflow/workflow-trigger/utils/sortAppEventsByLabel';

describe('sortAppEventsByLabel', () => {
  it('should sort events by label without changing the input', () => {
    const appEvents = [
      { name: 'messageAdded', label: 'Message added' },
      { name: 'callEnded', label: 'Call ended' },
    ];

    expect(sortAppEventsByLabel(appEvents)).toEqual([
      { name: 'callEnded', label: 'Call ended' },
      { name: 'messageAdded', label: 'Message added' },
    ]);
    expect(appEvents[0].name).toBe('messageAdded');
  });
});
