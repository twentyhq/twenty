import { useDragDropManager } from '@dnd-kit/react';
import { act, render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { useCallback, useEffect, useState } from 'react';

import { RecordDragDropContextProvider } from '@/object-record/record-drag/components/RecordDragDropContextProvider';
import { RecordDragEndDropZone } from '@/object-record/record-drag/components/RecordDragEndDropZone';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { RECORD_TABLE_ROW_DND_TYPE } from '@/object-record/record-table/constants/RecordTableRowDndType';
import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const ROW_HEIGHT = 33;
const HEADER_HEIGHT = 33;
const TABLE_WIDTH = 800;

const RECORDS = [
  { id: 'rec-0', name: 'Ivan Zhao' },
  { id: 'rec-1', name: 'Dario Amodei' },
  { id: 'rec-2', name: 'Patrick Collison' },
  { id: 'rec-3', name: 'Brian Chesky' },
  { id: 'rec-4', name: 'Dylan Field' },
];

type Rect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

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

const TestRow = ({ recordId, index }: { recordId: string; index: number }) => {
  const [rowElement, setRowElement] = useState<HTMLDivElement | null>(null);
  const [handleElement, setHandleElement] = useState<Element | null>(null);

  const handleRowRef = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) {
        setElementRect(element, {
          left: 0,
          top: HEADER_HEIGHT + index * ROW_HEIGHT,
          width: TABLE_WIDTH,
          height: ROW_HEIGHT,
        });
      }
      setRowElement(element);
    },
    [index],
  );

  const handleGripRef = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) {
        setElementRect(element, {
          left: 0,
          top: HEADER_HEIGHT + index * ROW_HEIGHT,
          width: 24,
          height: ROW_HEIGHT,
        });
      }
      setHandleElement(element);
    },
    [index],
  );

  return (
    <div data-testid={`row-slot-${index}`} ref={handleRowRef}>
      <div data-testid={`handle-${index}`} ref={handleGripRef}>
        Grip
      </div>
      <RecordTableRowSortable
        recordId={recordId}
        index={index}
        droppableId="no-group"
        rowElement={rowElement}
        handleElement={handleElement}
      />
    </div>
  );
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

const ManagerInspector = ({
  onManager,
}: {
  onManager: (manager: ReturnType<typeof useDragDropManager>) => void;
}) => {
  const manager = useDragDropManager();

  useEffect(() => {
    onManager(manager);
  }, [manager, onManager]);

  return null;
};

const waitForNextTick = (ms = 30) =>
  new Promise((resolve) => setTimeout(resolve, ms));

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
        media: '',
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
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

  const renderTable = (onRecordDrop = jest.fn()) => {
    let manager: ReturnType<typeof useDragDropManager> = null;

    render(
      <JotaiProvider store={jotaiStore}>
        <RecordSelectionComponentInstanceContext.Provider
          value={{ instanceId: 'test-table' }}
        >
          <div
            ref={(element) => {
              if (element) {
                setElementRect(element, {
                  left: 0,
                  top: 0,
                  width: TABLE_WIDTH,
                  height: 600,
                });
              }
            }}
          >
            <RecordDragDropContextProvider
              getDroppableItemCount={() => RECORDS.length}
              onRecordDrop={onRecordDrop}
              renderDragOverlay={() => <div>Overlay</div>}
            >
              <ManagerInspector
                onManager={(nextManager) => {
                  manager = nextManager;
                }}
              />
              {RECORDS.map((record, index) => (
                <TestRow key={record.id} recordId={record.id} index={index} />
              ))}
              <RecordDragEndDropZone
                droppableId="no-group"
                dndType={RECORD_TABLE_ROW_DND_TYPE}
                index={RECORDS.length}
              >
                <div
                  data-testid="end-drop-zone"
                  ref={(element) => {
                    if (element?.parentElement) {
                      setElementRect(element.parentElement, {
                        left: 0,
                        top: HEADER_HEIGHT + RECORDS.length * ROW_HEIGHT,
                        width: TABLE_WIDTH,
                        height: ROW_HEIGHT,
                      });
                    }
                  }}
                >
                  Add New
                </div>
              </RecordDragEndDropZone>
            </RecordDragDropContextProvider>
          </div>
        </RecordSelectionComponentInstanceContext.Provider>
      </JotaiProvider>,
    );

    return {
      getManager: () => manager,
      onRecordDrop,
    };
  };

  const getRowDropTarget = (index: number) =>
    screen
      .getByTestId(`row-slot-${index}`)
      .querySelector('[data-orientation="horizontal"]');

  const movePointerTo = async (
    manager: ReturnType<typeof useDragDropManager>,
    clientX: number,
    clientY: number,
  ) => {
    await act(async () => {
      document.dispatchEvent(
        createPointerEvent('pointermove', clientX, clientY),
      );
      await waitForNextTick();
      manager?.collisionObserver.forceUpdate();
      await waitForNextTick();
    });
  };

  it('shows the top insertion line and drops the last row at index 0 without a prior re-render', async () => {
    const { getManager, onRecordDrop } = renderTable();
    const manager = getManager();

    expect(manager).not.toBeNull();

    const droppables = Array.from(manager?.registry.droppables ?? []);
    const draggables = Array.from(manager?.registry.draggables ?? []);

    expect(droppables.every((droppable) => Boolean(droppable.element))).toBe(
      true,
    );
    expect(
      draggables.every(
        (draggable) => Boolean(draggable.element) && Boolean(draggable.handle),
      ),
    ).toBe(true);

    expect(
      getRowDropTarget(0)?.parentElement?.getAttribute('data-first-row'),
    ).toBe('true');
    expect(
      getRowDropTarget(1)?.parentElement?.getAttribute('data-first-row'),
    ).toBe('false');

    const handle4 = screen.getByTestId('handle-4');
    const startY = HEADER_HEIGHT + 4 * ROW_HEIGHT + 16;

    await act(async () => {
      handle4.dispatchEvent(createPointerEvent('pointerdown', 12, startY));
      document.dispatchEvent(
        createPointerEvent('pointermove', 12, startY - 12),
      );
      await waitForNextTick(80);
    });

    await movePointerTo(manager, 12, HEADER_HEIGHT + ROW_HEIGHT + 14);
    expect(getRowDropTarget(1)?.getAttribute('data-drag-over')).toBe('true');

    // A single pointer jump into row 0's top half must update onDragOver immediately.
    await movePointerTo(manager, 12, HEADER_HEIGHT + 5);
    const row0DropTarget = getRowDropTarget(0);
    expect(row0DropTarget?.getAttribute('data-drag-over')).toBe('true');
    expect(row0DropTarget?.getAttribute('data-leading')).toBe('true');
    expect(getRowDropTarget(1)?.getAttribute('data-drag-over')).toBeNull();

    await act(async () => {
      document.dispatchEvent(
        createPointerEvent('pointerup', 12, HEADER_HEIGHT + 5),
      );
      await waitForNextTick(50);
    });

    expect(onRecordDrop).toHaveBeenCalledTimes(1);
    expect(onRecordDrop).toHaveBeenCalledWith({
      draggedRecordId: 'rec-4',
      destinationIndex: 0,
      sourceDroppableId: 'no-group',
      destinationDroppableId: 'no-group',
    });
  });

  it('drops the first row at the bottom end drop zone', async () => {
    const { getManager, onRecordDrop } = renderTable();
    const manager = getManager();

    const handle0 = screen.getByTestId('handle-0');
    const startY = HEADER_HEIGHT + 16;

    await act(async () => {
      handle0.dispatchEvent(createPointerEvent('pointerdown', 12, startY));
      document.dispatchEvent(
        createPointerEvent('pointermove', 12, startY + 12),
      );
      await waitForNextTick(80);
    });

    const endZoneY = HEADER_HEIGHT + RECORDS.length * ROW_HEIGHT + 10;
    await movePointerTo(manager, 12, endZoneY);

    const endDropTarget = screen
      .getByTestId('end-drop-zone')
      .parentElement?.querySelector('[data-orientation="horizontal"]');
    expect(endDropTarget?.getAttribute('data-drag-over')).toBe('true');

    await act(async () => {
      document.dispatchEvent(createPointerEvent('pointerup', 12, endZoneY));
      await waitForNextTick(50);
    });

    expect(onRecordDrop).toHaveBeenCalledTimes(1);
    expect(onRecordDrop).toHaveBeenCalledWith({
      draggedRecordId: 'rec-0',
      destinationIndex: RECORDS.length - 1,
      sourceDroppableId: 'no-group',
      destinationDroppableId: 'no-group',
    });
  });
});
