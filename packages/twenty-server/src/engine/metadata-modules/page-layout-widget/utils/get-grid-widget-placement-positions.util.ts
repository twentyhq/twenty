import {
  PageLayoutTabLayoutMode,
  type PageLayoutWidgetGridPosition,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';

type GridWidget = {
  id: string;
  position: PageLayoutWidgetGridPosition;
};

const areGridPositionsOverlapping = (
  first: PageLayoutWidgetGridPosition,
  second: PageLayoutWidgetGridPosition,
) =>
  first.row < second.row + second.rowSpan &&
  second.row < first.row + first.rowSpan &&
  first.column < second.column + second.columnSpan &&
  second.column < first.column + first.columnSpan;

export const getGridWidgetPlacementPositions = ({
  widgets,
  widgetToPlace,
}: {
  widgets: Pick<PageLayoutWidgetDTO, 'id' | 'position'>[];
  widgetToPlace: GridWidget;
}): GridWidget[] => {
  const placedWidgets: GridWidget[] = [widgetToPlace];
  const pushedWidgets: GridWidget[] = [];

  const siblings = widgets
    .flatMap(({ id, position }) =>
      id !== widgetToPlace.id &&
      position?.layoutMode === PageLayoutTabLayoutMode.GRID
        ? [{ id, position }]
        : [],
    )
    .sort(
      (first, second) =>
        first.position.row - second.position.row ||
        first.position.column - second.position.column,
    );

  for (const sibling of siblings) {
    let position = sibling.position;
    let blockingWidget = placedWidgets.find((placedWidget) =>
      areGridPositionsOverlapping(placedWidget.position, position),
    );

    while (isDefined(blockingWidget)) {
      position = {
        ...position,
        row: blockingWidget.position.row + blockingWidget.position.rowSpan,
      };
      blockingWidget = placedWidgets.find((placedWidget) =>
        areGridPositionsOverlapping(placedWidget.position, position),
      );
    }

    placedWidgets.push({ id: sibling.id, position });

    if (position.row !== sibling.position.row) {
      pushedWidgets.push({ id: sibling.id, position });
    }
  }

  return [widgetToPlace, ...pushedWidgets];
};
