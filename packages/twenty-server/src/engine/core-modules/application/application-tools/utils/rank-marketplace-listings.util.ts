type SearchableListing = {
  name: string;
  description: string;
  category: string;
  author: string;
};

const countMatches = (words: string[], text: string): number =>
  words.filter((word) => text.includes(word)).length;

// Filler words like "integration" must not hide a listing whose name matches
export const rankMarketplaceListings = <TListing extends SearchableListing>({
  listings,
  query = '',
}: {
  listings: TListing[];
  query?: string;
}): TListing[] => {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 0);

  if (words.length === 0) {
    return listings;
  }

  return listings
    .map((listing) => {
      const { name, description, category, author } = listing;

      return {
        listing,
        nameMatchCount: countMatches(words, name.toLowerCase()),
        matchCount: countMatches(
          words,
          `${name} ${description} ${category} ${author}`.toLowerCase(),
        ),
      };
    })
    .filter(({ matchCount }) => matchCount > 0)
    .sort(
      (first, second) =>
        second.nameMatchCount - first.nameMatchCount ||
        second.matchCount - first.matchCount,
    )
    .map(({ listing }) => listing);
};
