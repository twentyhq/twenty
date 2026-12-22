import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';

import { useKeepScrollPositionOnPrepend } from '@/activities/emails/hooks/useKeepScrollPositionOnPrepend';

const VIEWPORT_HEIGHT = 100;

let scrollHeight = 500;

const ScrollContainer = ({ firstItemId }: { firstItemId: string }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useKeepScrollPositionOnPrepend({ scrollContainerRef, firstItemId });

  return (
    <div
      role="log"
      ref={(element) => {
        scrollContainerRef.current = element;

        if (element !== null) {
          Object.defineProperty(element, 'scrollHeight', {
            configurable: true,
            get: () => scrollHeight,
          });
          Object.defineProperty(element, 'clientHeight', {
            configurable: true,
            get: () => VIEWPORT_HEIGHT,
          });
        }
      }}
    >
      messages
    </div>
  );
};

describe('useKeepScrollPositionOnPrepend', () => {
  beforeEach(() => {
    scrollHeight = 500;
  });

  it('opens on the latest messages', () => {
    render(<ScrollContainer firstItemId="message-200" />);

    expect(screen.getByRole('log').scrollTop).toBe(400);
  });

  it('keeps the messages on screen in place when older ones load above', () => {
    const { rerender } = render(<ScrollContainer firstItemId="message-200" />);
    const scrollContainer = screen.getByRole('log');

    scrollContainer.scrollTop = 0;
    fireEvent.scroll(scrollContainer);

    scrollHeight = 1300;
    rerender(<ScrollContainer firstItemId="message-1" />);

    expect(scrollContainer.scrollTop).toBe(800);
  });

  it('leaves the position alone when messages are added below', () => {
    const { rerender } = render(<ScrollContainer firstItemId="message-200" />);
    const scrollContainer = screen.getByRole('log');

    scrollContainer.scrollTop = 150;
    fireEvent.scroll(scrollContainer);

    scrollHeight = 560;
    rerender(<ScrollContainer firstItemId="message-200" />);

    expect(scrollContainer.scrollTop).toBe(150);
  });
});
