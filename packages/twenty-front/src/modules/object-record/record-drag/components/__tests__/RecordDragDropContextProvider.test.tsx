import { useDragDropManager } from '@dnd-kit/react';
import { act, render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { useCallback, useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordDragDropContextProvider } from '@/object-record/record-drag/components/RecordDragDropContextProvider';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const ROW_HEIGHT = 33;
const HEADER_HEIGHT = 33;
const TABLE_WIDTH = 800;
const POINTER_X = 12;
const DROPPABLE_ID = 'no-group';

const RECORD_IDS = ['rec-0', 'rec-1', 'rec-2', 'rec-3', 'rec-4'];

type Rect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type DragDropManager = ReturnType<typeof useDragDropManager>;

const setElementRect = ({
  element,
  rect,
}: {
  element: Element;
  rect: Rect;
}) => {
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      ...rect,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      x: rect.left,
      y: rect.top,
      toJSON: () => {},
    }),
  });
};

const getRowTop = (index: number) => HEADER_HEIGHT + index * ROW_HEIGHT;

type TestRowProps = {
  recordId: string;
  index: number;
};

const TestRow = ({ recordId, index }: TestRowProps) => {
  const rowElementRef = useRef<HTMLDivElement>(null);
  const handleElementRef = useRef<Element>(null);

  const setRowElement = useCallback(
    (element: HTMLDivElement | null) => {
      if (isDefined(element)) {
        setElementRect({
          element,
          rect: {
            left: 0,
            top: getRowTop(index),
            width: TABLE_WIDTH,
            height: ROW_HEIGHT,
          },
        });
      }
      rowElementRef.current = element;
    },
    [index],
  );

  const setHandleElement = useCallback(
    (element: HTMLDivElement | null) => {
      if (isDefined(element)) {
        setElementRect({
          element,
          rect: {
            left: 0,
            top: getRowTop(index),
            width: 24,
            height: ROW_HEIGHT,
          },
        });
      }
      handleElementRef.current = element;
    },
    [index],
  );

  return (
    <div data-testid={`row-${index}`} ref={setRowElement}>
      <div data-testid={`handle-${index}`} ref={setHandleElement} />
      <RecordTableRowSortable
        recordId={recordId}
        index={index}
        droppableId={DROPPABLE_ID}
        rowElementRef={rowElementRef}
        handleElementRef={handleElementRef}
      />
    </div>
  );
};

type DragDropManagerCaptureEffectProps = {
  onManager: (manager: DragDropManager) => void;
};

const DragDropManagerCaptureEffect = ({
  onManager,
}: DragDropManagerCaptureEffectProps) => {
  const manager = useDragDropManager();

  useEffect(() => {
    onManager(manager);
  }, [manager, onManager]);

  return null;
};

const createPointerEvent = ({
  type,
  clientY,
}: {
  type: string;
  clientY: number;
}) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: POINTER_X,
    clientY,
    button: 0,
    isPrimary: true,
    pointerId: 1,
    pointerType: 'mouse',
  });

const sleep = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const renderTable = () => {
  const onRecordDrop = jest.fn();
  const managerRef: { current: DragDropManager } = { current: null };

  render(
    <JotaiProvider store={jotaiStore}>
      <RecordSelectionComponentInstanceContext.Provider
        value={{ instanceId: 'test-table' }}
      >
        <RecordDragDropContextProvider
          getDroppableItemCount={() => RECORD_IDS.length}
          onRecordDrop={onRecordDrop}
          renderDragOverlay={() => <div>Overlay</div>}
        >
          <DragDropManagerCaptureEffect
            onManager={(manager) => {
              managerRef.current = manager;
            }}
          />
          {RECORD_IDS.map((recordId, index) => (
            <TestRow key={recordId} recordId={recordId} index={index} />
          ))}
        </RecordDragDropContextProvider>
      </RecordSelectionComponentInstanceContext.Provider>
    </JotaiProvider>,
  );

  return { manager: managerRef.current, onRecordDrop };
};

const getRowDropTarget = (index: number) =>
  screen
    .getByTestId(`row-${index}`)
    .querySelector('[data-orientation="horizontal"]');

const movePointerTo = async ({
  manager,
  clientY,
}: {
  manager: DragDropManager;
  clientY: number;
}) => {
  await act(async () => {
    document.dispatchEvent(
      createPointerEvent({ type: 'pointermove', clientY }),
    );
    await sleep(30);
    manager?.collisionObserver.forceUpdate();
    await sleep(30);
  });
};

describe('RecordDragDropContextProvider', () => {
  let getComputedStyleSpy: jest.SpyInstance;

  beforeAll(() => {
    if (typeof globalThis.PointerEvent === 'undefined') {
      class PointerEventPolyfill extends MouseEvent {
        isPrimary: boolean;
        pointerId: number;
        pointerType: string;

        constructor(
          type: string,
          params: MouseEventInit & {
            isPrimary?: boolean;
            pointerId?: number;
            pointerType?: string;
          } = {},
        ) {
          super(type, params);
          this.isPrimary = params.isPrimary ?? true;
          this.pointerId = params.pointerId ?? 1;
          this.pointerType = params.pointerType ?? 'mouse';
        }
      }

      Object.defineProperty(globalThis, 'PointerEvent', {
        configurable: true,
        value: PointerEventPolyfill,
      });
    }

    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
      configurable: true,
      value: () => {},
    });

    if (typeof document.elementFromPoint !== 'function') {
      document.elementFromPoint = () => null;
    }

    if (typeof window.matchMedia !== 'function') {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: () => ({
          matches: false,
          addEventListener: () => {},
          removeEventListener: () => {},
        }),
      });
    }

    setElementRect({
      element: document.body,
      rect: { left: 0, top: 0, width: 1024, height: 768 },
    });

    const originalGetComputedStyle = window.getComputedStyle.bind(window);

    getComputedStyleSpy = jest
      .spyOn(window, 'getComputedStyle')
      .mockImplementation((element, pseudo) => {
        const style = originalGetComputedStyle(element, pseudo);

        return new Proxy(style, {
          get(target, property) {
            if (
              (property === 'overflow' ||
                property === 'overflowX' ||
                property === 'overflowY') &&
              !target[property]
            ) {
              return 'visible';
            }
            const value = Reflect.get(target, property);

            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      });

    for (const target of [document, Element.prototype]) {
      Object.defineProperty(target, 'getAnimations', {
        configurable: true,
        value: () => [],
      });
    }

    if (typeof globalThis.IntersectionObserver === 'undefined') {
      Object.defineProperty(globalThis, 'IntersectionObserver', {
        configurable: true,
        value: class {
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      });
    }
  });

  afterAll(() => {
    getComputedStyleSpy?.mockRestore();
  });

  beforeEach(() => {
    resetJotaiStore();
  });

  it('shows the insertion line above the first row and drops the last row there', async () => {
    const { manager, onRecordDrop } = renderTable();

    const lastRowY = getRowTop(4) + 16;

    await act(async () => {
      screen
        .getByTestId('handle-4')
        .dispatchEvent(
          createPointerEvent({ type: 'pointerdown', clientY: lastRowY }),
        );
      document.dispatchEvent(
        createPointerEvent({ type: 'pointermove', clientY: lastRowY - 12 }),
      );
      await sleep(80);
    });

    await movePointerTo({ manager, clientY: getRowTop(1) + 14 });

    expect(getRowDropTarget(1)?.getAttribute('data-drag-over')).toBe('true');

    await movePointerTo({ manager, clientY: getRowTop(0) + 25 });

    expect(getRowDropTarget(1)?.getAttribute('data-drag-over')).toBe('true');

    await movePointerTo({ manager, clientY: getRowTop(0) + 5 });

    expect(getRowDropTarget(0)?.getAttribute('data-drag-over')).toBe('true');
    expect(getRowDropTarget(1)?.getAttribute('data-drag-over')).toBeNull();

    await act(async () => {
      document.dispatchEvent(
        createPointerEvent({ type: 'pointerup', clientY: getRowTop(0) + 5 }),
      );
      await sleep(50);
    });

    expect(onRecordDrop).toHaveBeenCalledTimes(1);
    expect(onRecordDrop).toHaveBeenCalledWith({
      draggedRecordId: 'rec-4',
      sourceDroppableId: DROPPABLE_ID,
      destinationDroppableId: DROPPABLE_ID,
      destinationIndex: 0,
    });
  });
});
