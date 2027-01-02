import { Helmet } from '@dr.pogodin/react-helmet';

import { SALESFARCE_CLASS_NAME } from '@/salesfarce/constants/SalesfarceClassName';
import { SALESFARCE_DOCUMENT_TITLE_SUFFIX } from '@/salesfarce/constants/SalesfarceDocumentTitleSuffix';
import { SALESFARCE_FAVICON_IMAGE } from '@/salesfarce/constants/SalesfarceFaviconImage';
import { SeasonalThemeEffect } from '@/ui/theme/effect-components/SeasonalThemeEffect';

type SalesfarceThemeProps = {
  isActive: boolean;
};

export const SalesfarceTheme = ({ isActive }: SalesfarceThemeProps) => (
  <>
    <SeasonalThemeEffect
      isActive={isActive}
      className={SALESFARCE_CLASS_NAME}
      faviconImage={SALESFARCE_FAVICON_IMAGE}
    />
    {isActive && (
      <Helmet titleTemplate={`%s${SALESFARCE_DOCUMENT_TITLE_SUFFIX}`} />
    )}
  </>
);
