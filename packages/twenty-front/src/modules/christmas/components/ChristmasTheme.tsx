import { Helmet } from '@dr.pogodin/react-helmet';

import { CHRISTMAS_CLASS_NAME } from '@/christmas/constants/ChristmasClassName';
import { CHRISTMAS_DOCUMENT_TITLE_SUFFIX } from '@/christmas/constants/ChristmasDocumentTitleSuffix';
import { CHRISTMAS_FAVICON_IMAGE } from '@/christmas/constants/ChristmasFaviconImage';
import { SeasonalThemeEffect } from '@/ui/theme/effect-components/SeasonalThemeEffect';

type ChristmasThemeProps = {
  isActive: boolean;
};

export const ChristmasTheme = ({ isActive }: ChristmasThemeProps) => (
  <>
    <SeasonalThemeEffect
      isActive={isActive}
      className={CHRISTMAS_CLASS_NAME}
      faviconImage={CHRISTMAS_FAVICON_IMAGE}
    />
    {isActive && (
      <Helmet titleTemplate={`%s${CHRISTMAS_DOCUMENT_TITLE_SUFFIX}`} />
    )}
  </>
);
