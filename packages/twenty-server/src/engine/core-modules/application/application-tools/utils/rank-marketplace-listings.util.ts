type SearchableListing = {
  name: string;
  description: string;
  categories: string[];
  author: string;
};

const countMatches = ({
  words,
  text,
}: {
  words: string[];
  text: string;
}): number => words.filter((word) => text.includes(word)).length;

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
      const { name, description, categories, author } = listing;

      return {
        listing,
        nameMatchCount: countMatches({ words, text: name.toLowerCase() }),
        matchCount: countMatches({
          words,
          text: `${name} ${description} ${categories.join(' ')} ${author}`.toLowerCase(),
        }),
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
