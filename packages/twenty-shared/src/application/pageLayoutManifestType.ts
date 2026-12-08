import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';
import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import {
  type PageLayoutTabLayoutMode,
  type PageLayoutType,
  type PageLayoutWidgetConditionalDisplay,
  type PageLayoutWidgetPosition,
  type PageLayoutWidgetUniversalConfiguration,
  type PageLayoutWidgetVerticalListHeightBehavior,
  type PageLayoutWidth,
  type WidgetType,
} from '@/types';

export type PageLayoutWidgetManifest = SyncableEntityOptions & {
  title: string;
  type: WidgetType;
  objectUniversalIdentifier?: string;
  conditionalAvailability?: ConditionalEvaluationNode;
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
  conditionalAvailability?: ConditionalEvaluationNode;
  widgets?: PageLayoutWidgetManifest[];
  pageLayoutUniversalIdentifier?: string;
};

export type PageLayoutManifest = SyncableEntityOptions & {
  name: string;
  type: PageLayoutType;
  objectUniversalIdentifier?: string;
  defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier?: string;
  isFirstTabPinned?: boolean;
  // PROTOTYPE (TWE-94): only read on STANDALONE_PAGE; omitted keeps today's full width.
  width?: PageLayoutWidth;
  tabs?: PageLayoutTabManifest[];
};
