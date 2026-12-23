import { Helmet } from '@dr.pogodin/react-helmet';

import { ChristmasThemeEffect } from '@/christmas/components/ChristmasThemeEffect';
import { CHRISTMAS_DOCUMENT_TITLE_SUFFIX } from '@/christmas/constants/ChristmasDocumentTitleSuffix';

type ChristmasThemeProps = {
  isActive: boolean;
};

export const ChristmasTheme = ({ isActive }: ChristmasThemeProps) => (
  <>
    <ChristmasThemeEffect isActive={isActive} />
    {isActive && (
      <Helmet titleTemplate={`%s${CHRISTMAS_DOCUMENT_TITLE_SUFFIX}`} />
    )}
  </>
);
