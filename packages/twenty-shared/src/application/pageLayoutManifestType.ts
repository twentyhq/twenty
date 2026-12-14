import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';
import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import {
  type PageLayoutTabLayoutMode,
  type PageLayoutType,
  type PageLayoutWidth,
  type PageLayoutWidgetConditionalDisplay,
  type PageLayoutWidgetPosition,
  type PageLayoutWidgetUniversalConfiguration,
  type PageLayoutWidgetVerticalListHeightBehavior,
  type WidgetType,
} from '@/types';

export type PageLayoutWidgetManifest = SyncableEntityOptions & {
  title: string;
  type: WidgetType;
  objectUniversalIdentifier?: string;
  conditionalAvailability?: ConditionalEvaluationNode | string;
  conditionalDisplay?: PageLayoutWidgetConditionalDisplay;
  position?: PageLayoutWidgetPosition;
  heightBehavior?: PageLayoutWidgetVerticalListHeightBehavior;
  configuration: PageLayoutWidgetUniversalConfiguration;
};

export type StandalonePageLayoutWidgetManifest = PageLayoutWidgetManifest & {
  pageLayoutTabUniversalIdentifier: string;
  position: PageLayoutWidgetPosition;
};

export type PageLayoutTabManifest = SyncableEntityOptions & {
  title: string;
  position: number;
  icon?: string;
  layoutMode?: PageLayoutTabLayoutMode;
  conditionalAvailability?: ConditionalEvaluationNode | string;
  widgets?: PageLayoutWidgetManifest[];
  pageLayoutUniversalIdentifier?: string;
};

export type PageLayoutManifest = SyncableEntityOptions & {
  name: string;
  type: PageLayoutType;
  objectUniversalIdentifier?: string;
  defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier?: string;
  isFirstTabPinned?: boolean;
  width?: PageLayoutWidth;
  tabs?: PageLayoutTabManifest[];
};
