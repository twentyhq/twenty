import { render } from '@testing-library/react';
import { useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { MainNavigationDrawerTabReflowEffect } from '@/navigation/animation/components/MainNavigationDrawerTabReflowEffect';

const TAB_ROW_HEIGHT = 40;
const TAB_WIDTH = 34;

const animate = jest.fn(() => ({ id: '' }));

let drawerHeight = 900;

const LAYOUT_PROPERTIES: PropertyDescriptorMap & ThisType<HTMLElement> = {
  clientHeight: { configurable: true, get: () => drawerHeight },
  offsetParent: {
    configurable: true,
    get() {
      return this.parentElement;
    },
  },
  offsetTop: { configurable: true, get: () => drawerHeight - TAB_ROW_HEIGHT },
  offsetLeft: {
    configurable: true,
    get() {
      return (
        Array.from(this.parentElement?.children ?? []).indexOf(this) * TAB_WIDTH
      );
    },
  },
  getAnimations: { configurable: true, value: () => [] },
  animate: { configurable: true, value: animate },
};

const Switcher = ({ tabKeys }: { tabKeys: string[] }) => {
  const switcherRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={switcherRef}>
      {tabKeys.map((tabKey) => (
        <button key={tabKey} data-navigation-drawer-tab-key={tabKey} />
      ))}
      <MainNavigationDrawerTabReflowEffect switcherRef={switcherRef} />
    </div>
  );
};

const renderMeasuredSwitcher = () => {
  const { rerender } = render(<Switcher tabKeys={['home', 'chat']} />);

  // The switcher ref is only attached once the first layout effects have run
  rerender(<Switcher tabKeys={['home', 'chat']} />);
  rerender(<Switcher tabKeys={['home', 'chat']} />);

  return { rerender };
};

describe('MainNavigationDrawerTabReflowEffect', () => {
  const originalProperties = Object.keys(LAYOUT_PROPERTIES).map(
    (name) =>
      [
        name,
        Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
      ] as const,
  );

  beforeEach(() => {
    drawerHeight = 900;
    animate.mockClear();
    Object.defineProperties(HTMLElement.prototype, LAYOUT_PROPERTIES);
  });

  afterEach(() => {
    for (const [name, descriptor] of originalProperties) {
      Reflect.deleteProperty(HTMLElement.prototype, name);

      if (isDefined(descriptor)) {
        Object.defineProperty(HTMLElement.prototype, name, descriptor);
      }
    }
  });

  it('should leave the tabs still when only the drawer height changes', () => {
    const { rerender } = renderMeasuredSwitcher();

    drawerHeight = 720;
    rerender(<Switcher tabKeys={['home', 'chat']} />);

    expect(animate).not.toHaveBeenCalled();
  });

  it('should slide the tabs that swap places', () => {
    const { rerender } = renderMeasuredSwitcher();

    rerender(<Switcher tabKeys={['chat', 'home']} />);

    expect(animate).toHaveBeenCalledTimes(2);
  });
});
