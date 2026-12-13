import { type Decorator } from '@storybook/react-vite';
import { addons, useEffect } from 'storybook/preview-api';

import { getPrimitiveNames, INSPECT, RESULT } from './madeOf';

export const MadeOfDecorator: Decorator = (
  Story,
  { id, canvasElement, viewMode },
) => {
  useEffect(() => {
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
  }, [id, canvasElement, viewMode]);

  return Story();
};
