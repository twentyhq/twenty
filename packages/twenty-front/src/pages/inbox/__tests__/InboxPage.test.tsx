import { render, screen } from '@testing-library/react';
import {
  createPath,
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { InboxPage } from '~/pages/inbox/InboxPage';

jest.mock('@/workspace/hooks/useIsFeatureEnabled');
jest.mock('@/ai-chat/instance/components/AiChatNewThreadPageContent', () => ({
  AiChatNewThreadPageContent: () => 'New chat',
}));

const THREAD_ID = '11111111-1111-4111-8111-111111111111';
const Destination = () => createPath(useLocation());

describe('InboxPage', () => {
  it.each([
    {
      path: '/inbox?viewId=open#top',
      expected: '/objects/inboxThreads?viewId=open#top',
    },
    {
      path: `/inbox/${THREAD_ID}?viewId=assigned#message`,
      expected: `/object/inboxThread/${THREAD_ID}?viewId=assigned#message`,
    },
    { path: '/inbox/invalid', expected: '/objects/inboxThreads' },
    { path: '/inbox/new', expected: 'New chat' },
    { path: '/inbox', enabled: false, expected: '/chat' },
    { path: '/inbox/new', enabled: false, expected: '/chat/new' },
  ])(
    'opens $path with $expected as the destination',
    ({ path, enabled = true, expected }) => {
      jest.mocked(useIsFeatureEnabled).mockReturnValue(enabled);

      render(
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={AppPath.AiChatInbox} element={<InboxPage />} />
            <Route path="*" element={<Destination />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText(expected)).toBeInTheDocument();
    },
  );
});
