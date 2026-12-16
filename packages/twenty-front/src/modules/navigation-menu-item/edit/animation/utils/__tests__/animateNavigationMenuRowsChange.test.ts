import { isDefined } from 'twenty-shared/utils';

import { animateNavigationMenuRowsChange } from '@/navigation-menu-item/edit/animation/utils/animateNavigationMenuRowsChange';

const ROW_HEIGHT_IN_PX = 30;

const createRow = (key: string) => {
  const row = document.createElement('div');

  row.dataset.navigationMenuRowKey = key;

  return row;
};

const renderList = (keys: string[]) => {
  const list = document.createElement('div');
  const trailingRow = document.createElement('div');

  list.dataset.navigationMenuRowList = '';
  list.append(...keys.map(createRow), trailingRow);
  document.body.append(list);

  return { list, trailingRow };
};

const getRowOrThrow = (key: string) => {
  const row = document.querySelector<HTMLElement>(
    `[data-navigation-menu-row-key="${key}"]`,
  );

  if (!isDefined(row)) {
    throw new Error(`Row ${key} is not rendered`);
  }

  return row;
};

const getAnimateCalls = (element: HTMLElement) =>
  jest
    .mocked(element.animate)
    .mock.calls.filter(
      (_call, index) =>
        jest.mocked(element.animate).mock.contexts[index] === element,
    );

const getAnimatedKeyframes = (element: HTMLElement) =>
  getAnimateCalls(element).map(([keyframes]) => keyframes);

describe('animateNavigationMenuRowsChange', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Object.defineProperty(HTMLElement.prototype, 'animate', {
      configurable: true,
      value: jest.fn(() => ({
        id: '',
        playState: 'running',
        pause: jest.fn(),
        play: jest.fn(),
      })),
    });
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      configurable: true,
      value: jest.fn(() => []),
    });
    Object.defineProperty(document, 'getAnimations', {
      configurable: true,
      value: jest.fn(() => []),
    });
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        const siblings = Array.from(this.parentElement?.children ?? []);

        return new DOMRect(0, siblings.indexOf(this) * ROW_HEIGHT_IN_PX, 0, 0);
      });
    jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 0;
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return what the change returns', () => {
    renderList(['companies']);

    const result = animateNavigationMenuRowsChange({
      change: () => 'created-id',
      durationInMs: 300,
      insertionPreviewReplacementDurationInMs: 150,
    });

    expect(result).toBe('created-id');
  });

  it('should fade in a row added to a list and leave the others still', () => {
    const { list, trailingRow } = renderList(['companies', 'people']);

    animateNavigationMenuRowsChange({
      change: () => list.insertBefore(createRow('tasks'), trailingRow),
      durationInMs: 300,
      insertionPreviewReplacementDurationInMs: 150,
    });

    expect(getAnimatedKeyframes(getRowOrThrow('tasks'))).toEqual([
      [
        expect.objectContaining({ opacity: 0 }),
        expect.objectContaining({ opacity: 1 }),
      ],
    ]);
    expect(getAnimatedKeyframes(getRowOrThrow('companies'))).toEqual([]);
    expect(getAnimatedKeyframes(getRowOrThrow('people'))).toEqual([]);
  });

  it('should firm up a row in the slot the insertion preview held, without emptying it', () => {
    const { list, trailingRow } = renderList(['companies']);
    const insertionPreview = document.createElement('div');

    insertionPreview.dataset.navigationMenuInsertionPreview = '';
    list.insertBefore(insertionPreview, trailingRow);

    animateNavigationMenuRowsChange({
      change: () => insertionPreview.replaceWith(createRow('tasks')),
      durationInMs: 300,
      insertionPreviewReplacementDurationInMs: 150,
    });

    expect(getAnimateCalls(getRowOrThrow('tasks'))).toEqual([
      [
        [{ opacity: 0.4 }, { opacity: 1 }],
        expect.objectContaining({ duration: 150 }),
      ],
    ]);
  });

  it('should close the gap a removed row leaves behind', () => {
    renderList(['companies', 'people', 'tasks']);

    animateNavigationMenuRowsChange({
      change: () => getRowOrThrow('people').remove(),
      durationInMs: 300,
      insertionPreviewReplacementDurationInMs: 150,
    });

    expect(getAnimatedKeyframes(getRowOrThrow('tasks'))).toEqual([
      [{ marginTop: '30px' }, { marginTop: '0px' }],
    ]);
    expect(getAnimatedKeyframes(getRowOrThrow('companies'))).toEqual([]);
  });

  it('should slide two rows that swap places', () => {
    const { list } = renderList(['companies', 'people']);

    animateNavigationMenuRowsChange({
      change: () =>
        list.insertBefore(getRowOrThrow('people'), getRowOrThrow('companies')),
      durationInMs: 300,
      insertionPreviewReplacementDurationInMs: 150,
    });

    expect(getAnimatedKeyframes(getRowOrThrow('people'))).toEqual([
      [{ transform: 'translateY(30px)' }, { transform: 'translateY(0)' }],
    ]);
    expect(getAnimatedKeyframes(getRowOrThrow('companies'))).toEqual([
      [{ transform: 'translateY(-30px)' }, { transform: 'translateY(0)' }],
    ]);
  });

  it('should not animate the rows of a list that did not exist before', () => {
    animateNavigationMenuRowsChange({
      change: () => renderList(['companies', 'people']),
      durationInMs: 300,
      insertionPreviewReplacementDurationInMs: 150,
    });

    expect(getAnimatedKeyframes(getRowOrThrow('companies'))).toEqual([]);
    expect(getAnimatedKeyframes(getRowOrThrow('people'))).toEqual([]);
  });
});
