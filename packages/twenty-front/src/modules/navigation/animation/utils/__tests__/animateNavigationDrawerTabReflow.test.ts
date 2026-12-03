import { NAVIGATION_DRAWER_TAB_REFLOW_ANIMATION_ID } from '@/navigation/animation/constants/NavigationDrawerTabReflowAnimationId';
import { animateNavigationDrawerTabReflow } from '@/navigation/animation/utils/animateNavigationDrawerTabReflow';

const createTabCell = ({
  tabKey,
  left,
  isDragPlaceholder = false,
}: {
  tabKey: string;
  left: number;
  isDragPlaceholder?: boolean;
}) => {
  const element = document.createElement('div');

  Object.defineProperty(element, 'offsetLeft', { value: left });
  Object.defineProperty(element, 'offsetTop', { value: 0 });
  Object.defineProperty(element, 'animate', {
    value: jest.fn(() => ({ id: '' })),
  });
  Object.defineProperty(element, 'getAnimations', {
    configurable: true,
    value: jest.fn(() => []),
  });

  return { tabKey, element, isDragPlaceholder };
};

const getAnimatedKeyframes = (element: HTMLElement) =>
  jest.mocked(element.animate).mock.calls.map(([keyframes]) => keyframes);

describe('animateNavigationDrawerTabReflow', () => {
  it('should fade in a tab that was not in the bar before', () => {
    const tabCell = createTabCell({ tabKey: 'new-tab', left: 76 });

    animateNavigationDrawerTabReflow({
      tabCells: [tabCell],
      previousPositionByTabKey: new Map(),
      durationInMs: 300,
    });

    expect(getAnimatedKeyframes(tabCell.element)).toEqual([
      [{ opacity: 0 }, { opacity: 1 }],
    ]);
  });

  it('should slide a tab from its previous slot', () => {
    const tabCell = createTabCell({ tabKey: 'tab', left: 76 });

    animateNavigationDrawerTabReflow({
      tabCells: [tabCell],
      previousPositionByTabKey: new Map([['tab', { left: 110, top: 0 }]]),
      durationInMs: 300,
    });

    expect(getAnimatedKeyframes(tabCell.element)).toEqual([
      [{ transform: 'translate(34px, 0px)' }, { transform: 'translate(0, 0)' }],
    ]);
  });

  it('should leave a tab that did not move alone', () => {
    const tabCell = createTabCell({ tabKey: 'tab', left: 76 });

    animateNavigationDrawerTabReflow({
      tabCells: [tabCell],
      previousPositionByTabKey: new Map([['tab', { left: 76, top: 0 }]]),
      durationInMs: 300,
    });

    expect(getAnimatedKeyframes(tabCell.element)).toEqual([]);
  });

  it('should not animate the placeholder of a tab being dragged', () => {
    const tabCell = createTabCell({
      tabKey: 'tab',
      left: 76,
      isDragPlaceholder: true,
    });

    animateNavigationDrawerTabReflow({
      tabCells: [tabCell],
      previousPositionByTabKey: new Map([['tab', { left: 110, top: 0 }]]),
      durationInMs: 300,
    });

    expect(getAnimatedKeyframes(tabCell.element)).toEqual([]);
  });

  it('should continue from where an interrupted slide left the tab', () => {
    const tabCell = createTabCell({ tabKey: 'tab', left: 42 });
    let isSliding = true;

    Object.defineProperty(tabCell.element, 'getAnimations', {
      value: () => [
        {
          id: NAVIGATION_DRAWER_TAB_REFLOW_ANIMATION_ID,
          cancel: () => {
            isSliding = false;
          },
        },
      ],
    });
    jest
      .spyOn(tabCell.element, 'getBoundingClientRect')
      .mockImplementation(() => new DOMRect(isSliding ? 62 : 42, 0, 0, 0));

    animateNavigationDrawerTabReflow({
      tabCells: [tabCell],
      previousPositionByTabKey: new Map([['tab', { left: 76, top: 0 }]]),
      durationInMs: 300,
    });

    expect(getAnimatedKeyframes(tabCell.element)).toEqual([
      [{ transform: 'translate(54px, 0px)' }, { transform: 'translate(0, 0)' }],
    ]);
  });
});
