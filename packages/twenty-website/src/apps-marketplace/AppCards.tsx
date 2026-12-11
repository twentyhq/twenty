import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';

import { CardGrid, CoverCard } from '@/ui';

import { AppDefaultCover } from './AppDefaultCover';
import { AppIcon } from './AppIcon';
import { leadSentence } from './lead-sentence';
import { type MarketplaceApp } from './marketplace-app';

const CoverImage = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  width: 100%;
`;

type AppCardsProps = {
  apps: readonly MarketplaceApp[];
};

export function AppCards({ apps }: AppCardsProps) {
  return (
    <CardGrid as="ul">
      {apps.map((app) => (
        <li key={app.slug}>
          <CoverCard
            cover={
              isDefined(app.coverUrl) ? (
                <CoverImage alt="" loading="lazy" src={app.coverUrl} />
              ) : (
                <AppDefaultCover app={app} tilePx={40} />
              )
            }
            description={leadSentence(app.tagline)}
            href={`/apps/${app.slug}`}
            logo={<AppIcon app={app} sizePx={40} />}
            title={app.name}
          />
        </li>
      ))}
    </CardGrid>
  );
}
