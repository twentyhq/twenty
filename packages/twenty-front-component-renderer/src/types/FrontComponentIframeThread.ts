import { type ThreadMessagePort } from '@quilted/threads';

import { type FrontComponentIframeExports } from '@/types/FrontComponentIframeExports';
import { type FrontComponentIframeHostThreadExports } from '@/types/FrontComponentIframeHostThreadExports';

export type FrontComponentIframeThread = ThreadMessagePort<
  FrontComponentIframeExports,
  FrontComponentIframeHostThreadExports
>;
