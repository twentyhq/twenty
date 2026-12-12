import { type MarketplaceAppDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app.dto';
import { type ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { SearchMarketplaceTool } from 'src/engine/core-modules/application/application-tools/tools/search-marketplace.tool';
import { type ApplicationService } from 'src/engine/core-modules/application/application.service';

const LINEAR = {
  id: 'linear-id',
  name: 'Linear',
  description: 'Manage issues',
  category: 'MCP servers',
  author: 'Linear',
  hasMcpServers: true,
} as MarketplaceAppDTO;

const PYLON = {
  ...LINEAR,
  id: 'pylon-id',
  name: 'Pylon',
  description: 'Manage support issues',
  author: 'Pylon',
} as MarketplaceAppDTO;

const searchMarketplace = async ({
  query,
  canSeeInstalledApplications,
}: {
  query?: string;
  canSeeInstalledApplications: boolean;
}) => {
  const findManyApplications = jest
    .fn()
    .mockResolvedValue([{ universalIdentifier: LINEAR.id }]);
  const tool = new SearchMarketplaceTool(
    {
      findReviewedMarketplaceApps: jest.fn().mockResolvedValue([PYLON, LINEAR]),
      canSeeInstalledApplications: jest
        .fn()
        .mockResolvedValue(canSeeInstalledApplications),
    } as unknown as ApplicationToolsService,
    { findManyApplications } as unknown as ApplicationService,
  );
  const { result } = await tool.execute({
    input: { query, kind: 'all' },
    context: { workspaceId: 'workspace-id' },
  });

  return {
    listings: (result as { listings: Record<string, unknown>[] }).listings,
    findManyApplications,
  };
};

describe('SearchMarketplaceTool', () => {
  it('says what is installed to a caller who may list applications', async () => {
    const { listings } = await searchMarketplace({
      canSeeInstalledApplications: true,
    });

    expect(listings).toEqual([
      expect.objectContaining({ name: 'Pylon', isInstalled: false }),
      expect.objectContaining({ name: 'Linear', isInstalled: true }),
    ]);
  });

  it('keeps what is installed from a caller who may not list applications', async () => {
    const { listings, findManyApplications } = await searchMarketplace({
      canSeeInstalledApplications: false,
    });

    expect(listings).toHaveLength(2);
    expect(JSON.stringify(listings)).not.toContain('isInstalled');
    expect(findManyApplications).not.toHaveBeenCalled();
  });

  it('puts a name match first and ignores filler words', async () => {
    const { listings } = await searchMarketplace({
      query: 'linear issues integration',
      canSeeInstalledApplications: false,
    });

    expect(listings.map(({ name }) => name)).toEqual(['Linear', 'Pylon']);
  });
});
