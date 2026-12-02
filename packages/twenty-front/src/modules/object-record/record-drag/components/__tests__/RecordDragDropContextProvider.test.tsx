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
const DROPPABLE_ID = 'no-group';

const RECORD_IDS = ['rec-0', 'rec-1', 'rec-2', 'rec-3', 'rec-4'];

type Rect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type DragDropManager = ReturnType<typeof useDragDropManager>;

const setElementRect = (element: Element, rect: Rect) => {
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

const TestRow = ({ recordId, index }: { recordId: string; index: number }) => {
  const rowElementRef = useRef<HTMLDivElement>(null);
  const handleElementRef = useRef<Element>(null);

  const setRowElement = useCallback(
    (element: HTMLDivElement | null) => {
      if (isDefined(element)) {
        setElementRect(element, {
          left: 0,
          top: getRowTop(index),
          width: TABLE_WIDTH,
          height: ROW_HEIGHT,
        });
      }
      rowElementRef.current = element;
    },
    [index],
  );

  const setHandleElement = useCallback(
    (element: HTMLDivElement | null) => {
      if (isDefined(element)) {
        setElementRect(element, {
          left: 0,
          top: getRowTop(index),
          width: 24,
          height: ROW_HEIGHT,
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

const DragDropManagerCaptureEffect = ({
  onManager,
}: {
  onManager: (manager: DragDropManager) => void;
}) => {
  const manager = useDragDropManager();

  useEffect(() => {
    onManager(manager);
  }, [manager, onManager]);

  return null;
};

const createPointerEvent = (type: string, clientX: number, clientY: number) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    button: 0,
    isPrimary: true,
    pointerId: 1,
    pointerType: 'mouse',
  });

const waitFor = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const renderTable = () => {
  const onRecordDrop = jest.fn();
  let manager: DragDropManager = null;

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
            onManager={(nextManager) => {
              manager = nextManager;
            }}
          />
          {RECORD_IDS.map((recordId, index) => (
            <TestRow key={recordId} recordId={recordId} index={index} />
          ))}
        </RecordDragDropContextProvider>
      </RecordSelectionComponentInstanceContext.Provider>
    </JotaiProvider>,
  );

  return { manager: manager as DragDropManager, onRecordDrop };
};

const getRowDropTarget = (index: number) =>
  screen
    .getByTestId(`row-${index}`)
    .querySelector('[data-orientation="horizontal"]');

const movePointerTo = async (manager: DragDropManager, clientY: number) => {
  await act(async () => {
    document.dispatchEvent(createPointerEvent('pointermove', 12, clientY));
    await waitFor(30);
    manager?.collisionObserver.forceUpdate();
    await waitFor(30);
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

      (globalThis as Record<string, unknown>).PointerEvent =
        PointerEventPolyfill;
    }

    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
      configurable: true,
      value: () => {},
    });

    if (typeof document.elementFromPoint !== 'function') {
      document.elementFromPoint = () => null;
    }

    if (typeof window.matchMedia !== 'function') {
      window.matchMedia = (() => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      })) as unknown as typeof window.matchMedia;
    }

    setElementRect(document.body, {
      left: 0,
      top: 0,
      width: 1024,
      height: 768,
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
      (globalThis as Record<string, unknown>).IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterAll(() => {
    getComputedStyleSpy?.mockRestore();
  });

  beforeEach(() => {
    resetJotaiStore();
  });

  it('registers every freshly mounted row as a drop target', () => {
    const { manager } = renderTable();

    const droppableElements = Array.from(
      manager?.registry.droppables ?? [],
    ).map((droppable) => droppable.element);

    expect(droppableElements).toEqual(
      RECORD_IDS.map((_, index) => screen.getByTestId(`row-${index}`)),
    );
  });

  it('shows the insertion line above the first row and drops the last row there', async () => {
    const { manager, onRecordDrop } = renderTable();

    const lastRowY = getRowTop(4) + 16;

    await act(async () => {
      screen
        .getByTestId('handle-4')
        .dispatchEvent(createPointerEvent('pointerdown', 12, lastRowY));
      document.dispatchEvent(
        createPointerEvent('pointermove', 12, lastRowY - 12),
      );
      await waitFor(80);
    });

    await movePointerTo(manager, getRowTop(1) + 14);

    expect(getRowDropTarget(1)?.getAttribute('data-drag-over')).toBe('true');

    await movePointerTo(manager, getRowTop(0) + 5);

    expect(getRowDropTarget(0)?.getAttribute('data-drag-over')).toBe('true');
    expect(getRowDropTarget(1)?.getAttribute('data-drag-over')).toBeNull();

    await act(async () => {
      document.dispatchEvent(
        createPointerEvent('pointerup', 12, getRowTop(0) + 5),
      );
      await waitFor(50);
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
