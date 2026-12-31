import { SIDE_PANEL_GROUP_PREVIEW_ITEM_COUNT } from '@/side-panel/constants/SidePanelGroupPreviewItemCount';

export const getSidePanelGroupPreview = (labels: string[]): string =>
  `${labels.slice(0, SIDE_PANEL_GROUP_PREVIEW_ITEM_COUNT).join(', ')}${
    labels.length > SIDE_PANEL_GROUP_PREVIEW_ITEM_COUNT ? '…' : ''
  }`;
