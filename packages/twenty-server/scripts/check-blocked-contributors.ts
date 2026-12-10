const IDENTITY_PATTERNS = [
  /noreply@anthropic\.com/i,
  /@anthropic\.com/i,
  /cursoragent@cursor\.com/i,
  /copilot-swe-agent\[bot\]/i,
];

const CO_AUTHOR_TRAILER_PATTERN = /^Co-authored-by:.*$/gim;

type Commit = {
  sha: string;
  commit: {
    message: string;
    author: { name: string; email: string };
    committer: { name: string; email: string };
  };
};

async function githubGet<TResponse>(
  url: string,
  token: string,
): Promise<TResponse> {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}: ${await response.text()}`);
  }

  return (await response.json()) as TResponse;
}

async function githubGetPaginated<TItem>(
  baseUrl: string,
  token: string,
): Promise<TItem[]> {
  const items: TItem[] = [];
  let page = 1;

  for (;;) {
    const separator = baseUrl.includes('?') ? '&' : '?';
    const batch = await githubGet<TItem[]>(
      `${baseUrl}${separator}per_page=100&page=${page}`,
      token,
    );

    items.push(...batch);

    if (batch.length < 100) {
      return items;
    }

    page += 1;
  }
}

// Only identity lines count: a squash commit's message also carries the PR description.
function findBlockedIdentities(commit: Commit): string[] {
  const identityHaystack = [
    commit.commit.author.name,
    commit.commit.author.email,
    commit.commit.committer.name,
    commit.commit.committer.email,
    ...(commit.commit.message.match(CO_AUTHOR_TRAILER_PATTERN) ?? []),
  ].join(' ');

  return IDENTITY_PATTERNS.flatMap((pattern) => {
    const match = identityHaystack.match(pattern);
    return match ? [match[0]] : [];
  });
}

async function fetchPrCommits(
  repo: string,
  prNumber: string,
  token: string,
): Promise<Commit[]> {
  return githubGetPaginated<Commit>(
    `https://api.github.com/repos/${repo}/pulls/${prNumber}/commits`,
    token,
  );
}

async function fetchMergeGroupCommits(
  repo: string,
  baseSha: string,
  headSha: string,
  token: string,
): Promise<Commit[]> {
  const comparison = await githubGet<{ commits: Commit[] }>(
    `https://api.github.com/repos/${repo}/compare/${baseSha}...${headSha}`,
    token,
  );

  return comparison.commits;
}

async function fetchCommitsToCheck(
  repo: string,
  token: string,
): Promise<Commit[] | undefined> {
  const prNumber = process.env.PR_NUMBER;
  const mergeGroupBaseSha = process.env.MERGE_GROUP_BASE_SHA;
  const mergeGroupHeadSha = process.env.MERGE_GROUP_HEAD_SHA;

  if (mergeGroupBaseSha && mergeGroupHeadSha) {
    return fetchMergeGroupCommits(
      repo,
      mergeGroupBaseSha,
      mergeGroupHeadSha,
      token,
    );
  }

  if (prNumber) {
    return fetchPrCommits(repo, prNumber, token);
  }

  return undefined;
}

async function main(): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  const commits =
    token && repo ? await fetchCommitsToCheck(repo, token) : undefined;

  if (!commits) {
    console.error(
      'Error: GITHUB_TOKEN, GITHUB_REPOSITORY and either PR_NUMBER or MERGE_GROUP_BASE_SHA and MERGE_GROUP_HEAD_SHA are required',
    );
    process.exit(1);
  }

  let violations = 0;

  for (const commit of commits) {
    const matches = findBlockedIdentities(commit);

    if (matches.length > 0) {
      console.error(
        `::error::Commit ${commit.sha} has a blocked bot author, committer or co-author (matched: ${matches.join(', ')})`,
      );
      violations += 1;
    }
  }

  if (violations > 0) {
    console.error(
      `\nFound ${violations} commit(s) attributed to blocked bot contributors.`,
    );
    console.error(
      'Rewrite the author/committer and strip Co-Authored-By trailers, then force-push:',
    );
    console.error(
      "  git rebase -i --exec 'git commit --amend --reset-author --no-edit' origin/main",
    );
    process.exit(1);
  }

  console.log(
    `No blocked contributors among the ${commits.length} commit(s) checked.`,
  );
}

main().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
