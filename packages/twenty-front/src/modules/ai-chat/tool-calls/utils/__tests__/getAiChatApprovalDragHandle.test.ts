import { getAiChatApprovalDragHandle } from '@/ai-chat/tool-calls/utils/getAiChatApprovalDragHandle';

describe('getAiChatApprovalDragHandle', () => {
  it('distinguishes a back edge from the active header and the body', () => {
    const edge = document.createElement('button');
    edge.dataset.stackIndex = '2';
    const header = document.createElement('div');
    header.dataset.approvalCardHeader = 'available';
    const title = document.createElement('span');
    header.append(title);

    expect(getAiChatApprovalDragHandle(edge)).toEqual({ edge });
    expect(getAiChatApprovalDragHandle(title)).toEqual({ edge: null });
    expect(getAiChatApprovalDragHandle(document.body)).toBeNull();
  });

  it.each(['button', 'a', 'input', 'textarea', 'select'])(
    'leaves header %s controls interactive',
    (tag) => {
      const header = document.createElement('div');
      header.dataset.approvalCardHeader = 'available';
      const control = document.createElement(tag);
      header.append(control);

      expect(getAiChatApprovalDragHandle(control)).toBeNull();
    },
  );
});
