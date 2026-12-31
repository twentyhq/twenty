import { type StoryContext } from '@storybook/react-vite';
import { addons } from 'storybook/preview-api';

import { getPrimitiveNames, INSPECT, RESULT } from './madeOf';

export const inspectStoryPrimitives = ({
  id,
  canvasElement,
  viewMode,
}: StoryContext) => {
  if (viewMode !== 'story') {
    return;
  }

  const channel = addons.getChannel();
  let previous: string | undefined;

  const refresh = () => {
    const primitives = getPrimitiveNames(canvasElement);
    const key = primitives.join(',');

    if (previous !== key) {
      previous = key;
      channel.emit(RESULT, { storyId: id, primitives });
    }
  };

  const observer = new MutationObserver(refresh);

  const inspect = (storyId?: string) => {
    observer.disconnect();
    previous = undefined;

    if (storyId === id) {
      observer.observe(canvasElement, {
        childList: true,
        subtree: true,
        attributeFilter: ['class'],
      });
      refresh();
    }
  };

  channel.on(INSPECT, inspect);
  return () => {
    observer.disconnect();
    channel.off(INSPECT, inspect);
  };
};
