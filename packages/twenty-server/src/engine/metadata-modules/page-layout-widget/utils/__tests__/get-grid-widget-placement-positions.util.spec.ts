import { PageLayoutTabLayoutMode } from 'twenty-shared/types';

import { getGridWidgetPlacementPositions } from 'src/engine/metadata-modules/page-layout-widget/utils/get-grid-widget-placement-positions.util';

const buildGridWidget = ({
  id,
  row,
  column = 0,
  rowSpan = 4,
  columnSpan = 6,
}: {
  id: string;
  row: number;
  column?: number;
  rowSpan?: number;
  columnSpan?: number;
}) => ({
  id,
  position: {
    layoutMode: PageLayoutTabLayoutMode.GRID as const,
    row,
    column,
    rowSpan,
    columnSpan,
  },
});

const toRowById = (widgets: { id: string; position: { row: number } }[]) =>
  Object.fromEntries(widgets.map(({ id, position }) => [id, position.row]));

describe('getGridWidgetPlacementPositions', () => {
  it('moves nothing when the target cells are free', () => {
    const result = getGridWidgetPlacementPositions({
      widgets: [buildGridWidget({ id: 'a', row: 0 })],
      widgetToPlace: buildGridWidget({ id: 'new', row: 4 }),
    });

    expect(toRowById(result)).toEqual({ new: 4 });
  });

  it('pushes an overlapping widget below the placed one and ignores its previous position', () => {
    const result = getGridWidgetPlacementPositions({
      widgets: [
        buildGridWidget({ id: 'a', row: 0 }),
        buildGridWidget({ id: 'b', row: 4 }),
        buildGridWidget({ id: 'beside', row: 0, column: 6 }),
      ],
      widgetToPlace: buildGridWidget({ id: 'b', row: 0 }),
    });

    expect(toRowById(result)).toEqual({ b: 0, a: 4 });
  });

  it('cascades pushes and keeps the pushed widgets in their order', () => {
    const result = getGridWidgetPlacementPositions({
      widgets: [
        buildGridWidget({ id: 'a', row: 0 }),
        buildGridWidget({ id: 'b', row: 4 }),
      ],
      widgetToPlace: buildGridWidget({ id: 'new', row: 2 }),
    });

    expect(toRowById(result)).toEqual({ new: 2, a: 6, b: 10 });
  });

  it('only pushes widgets whose columns overlap', () => {
    const result = getGridWidgetPlacementPositions({
      widgets: [
        buildGridWidget({ id: 'left', row: 0, columnSpan: 4 }),
        buildGridWidget({ id: 'right', row: 0, column: 8, columnSpan: 4 }),
      ],
      widgetToPlace: buildGridWidget({
        id: 'new',
        row: 0,
        column: 2,
        columnSpan: 4,
      }),
    });

    expect(toRowById(result)).toEqual({ new: 0, left: 4 });
  });

  it('ignores widgets without a grid position', () => {
    const result = getGridWidgetPlacementPositions({
      widgets: [
        {
          id: 'listed',
          position: {
            layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
            index: 0,
          },
        },
      ],
      widgetToPlace: buildGridWidget({ id: 'new', row: 0 }),
    });

    expect(toRowById(result)).toEqual({ new: 0 });
  });
});
