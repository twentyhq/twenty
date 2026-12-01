import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IntersectionObserverStub } from '../../testing/IntersectionObserverStub';
import { useFollowLatestContent } from '../useFollowLatestContent';

type ChatEndProps = { turnKey: number; contentKey: string };

const ChatEnd = ({ turnKey, contentKey }: ChatEndProps) => {
  const endRef = useFollowLatestContent<HTMLDivElement>({
    turnKey,
    contentKey,
  });

  return (
    <div>
      <div ref={endRef} />
    </div>
  );
};

describe('useFollowLatestContent', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('follows new content only while the reader is near the bottom', () => {
    const { rerender } = render(<ChatEnd turnKey={1} contentKey="Hel" />);

    rerender(<ChatEnd turnKey={1} contentKey="Hello" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(3);

    act(() => IntersectionObserverStub.instances[0].setIntersecting(false));
    rerender(<ChatEnd turnKey={1} contentKey="Hello there" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(3);

    rerender(<ChatEnd turnKey={2} contentKey="Hello there" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(4);
  });

  it('stops observing once unmounted', () => {
    const { unmount } = render(<ChatEnd turnKey={1} contentKey="Hello" />);
    const [observer] = IntersectionObserverStub.instances;

    expect(observer.isConnected).toBe(true);

    unmount();

    expect(observer.isConnected).toBe(false);
  });
});
