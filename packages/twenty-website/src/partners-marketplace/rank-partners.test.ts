import { completenessScore } from './completeness-score';
import { isGhost } from './is-ghost-partner';
import { type RankedMarketplacePartner } from './marketplace-partner';
import { rankPartners } from './rank-partners';

const base: RankedMarketplacePartner = {
  slug: 'x',
  name: 'X',
  description: 'A short description that keeps this partner visible.',
  calendarLink: '',
  partnerScope: [],
  region: [],
  languagesSpoken: [],
  hourlyRateUsd: null,
  projectBudgetMinUsd: null,
  links: {
    website: null,
    linkedin: null,
    x: null,
    github: null,
  },
  profilePictureUrl: '',
  city: '',
  country: '',
  skills: [],
  superPartner: false,
  services: [],
  portfolio: [],
  clients: [],
  directoryPriority: 0,
  serviceCount: 0,
  approvedCaseStudyCount: 0,
  approvedCaseStudyWithCoverCount: 0,
  rotationKey: 'b',
};

test('ghost detected, thin is not', () => {
  expect(
    isGhost({ ...base, slug: 'ghost', name: 'Ghost', description: '' }),
  ).toBe(true);
  expect(
    isGhost({
      ...base,
      slug: 'thin',
      name: 'Thin',
      description: 'a real short blurb about us — thin but visible',
    }),
  ).toBe(false);
});

test('awards four points per approved case study with a twelve-point cap', () => {
  expect(completenessScore({ ...base, approvedCaseStudyCount: 0 })).toBe(0);
  expect(completenessScore({ ...base, approvedCaseStudyCount: 1 })).toBe(4);
  expect(completenessScore({ ...base, approvedCaseStudyCount: 3 })).toBe(12);
  expect(completenessScore({ ...base, approvedCaseStudyCount: 4 })).toBe(12);
});

test('one approved case study outweighs picture, calendar and rate together', () => {
  const evidence = { ...base, approvedCaseStudyCount: 1 };
  const cheapFields = {
    ...base,
    profilePictureUrl: 'https://cdn.example.com/face.png',
    calendarLink: 'https://cal.example.com/slot',
    hourlyRateUsd: 200,
  };

  expect(completenessScore(evidence)).toBeGreaterThan(
    completenessScore(cheapFields),
  );
});

test('awards one extra point per approved case study that has a cover', () => {
  expect(
    completenessScore({
      ...base,
      approvedCaseStudyCount: 1,
      approvedCaseStudyWithCoverCount: 1,
    }),
  ).toBe(5);
  expect(
    completenessScore({
      ...base,
      approvedCaseStudyCount: 3,
      approvedCaseStudyWithCoverCount: 3,
    }),
  ).toBe(15);
  expect(
    completenessScore({
      ...base,
      approvedCaseStudyCount: 3,
      approvedCaseStudyWithCoverCount: 1,
    }),
  ).toBe(13);
});

test('never counts more covers than counted case studies', () => {
  expect(
    completenessScore({
      ...base,
      approvedCaseStudyCount: 1,
      approvedCaseStudyWithCoverCount: 3,
    }),
  ).toBe(5);
});

test('caps the cover bonus at the three counted case studies', () => {
  expect(
    completenessScore({
      ...base,
      approvedCaseStudyCount: 5,
      approvedCaseStudyWithCoverCount: 5,
    }),
  ).toBe(15);
});

test('directory priority wins over completeness', () => {
  const thinPriority = { ...base, slug: 'thin-priority', directoryPriority: 1 };
  const complete = {
    ...base,
    slug: 'complete',
    serviceCount: 4,
    approvedCaseStudyCount: 3,
    approvedCaseStudyWithCoverCount: 3,
    description: 'x'.repeat(120),
  };

  expect(
    rankPartners([complete, thinPriority]).map(({ slug }) => slug),
  ).toEqual(['thin-priority', 'complete']);
});

test('higher directory priority ranks first', () => {
  const low = { ...base, slug: 'low', directoryPriority: 8, rotationKey: 'a' };
  const high = {
    ...base,
    slug: 'high',
    directoryPriority: 16,
    rotationKey: 'z',
  };

  expect(rankPartners([low, high]).map(({ slug }) => slug)).toEqual([
    'high',
    'low',
  ]);
});

test('completeness wins when directory priority is equal', () => {
  const thin = {
    ...base,
    slug: 'thin',
    directoryPriority: 16,
    rotationKey: 'a',
  };
  const complete = {
    ...base,
    slug: 'complete',
    directoryPriority: 16,
    serviceCount: 1,
    rotationKey: 'z',
  };

  expect(rankPartners([thin, complete]).map(({ slug }) => slug)).toEqual([
    'complete',
    'thin',
  ]);
});

test('weekly rotation wins when priority and completeness are equal', () => {
  const hashName = {
    ...base,
    slug: 'hash-name',
    name: '#1_novilin',
    rotationKey: 'z',
  };
  const ordinaryName = {
    ...base,
    slug: 'ordinary-name',
    name: 'Zenith',
    rotationKey: 'a',
  };

  expect(
    rankPartners([hashName, ordinaryName]).map(({ slug }) => slug),
  ).toEqual(['ordinary-name', 'hash-name']);
});

test('the description threshold sits at one hundred and twenty characters', () => {
  expect(completenessScore({ ...base, description: 'x'.repeat(119) })).toBe(0);
  expect(completenessScore({ ...base, description: 'x'.repeat(120) })).toBe(2);
});

test('whitespace alone never earns the description points', () => {
  expect(completenessScore({ ...base, description: ' '.repeat(200) })).toBe(0);
});

test('a full profile scores twenty-three points', () => {
  expect(
    completenessScore({
      ...base,
      description: 'x'.repeat(120),
      profilePictureUrl: 'https://cdn.example.com/face.png',
      serviceCount: 4,
      approvedCaseStudyCount: 3,
      approvedCaseStudyWithCoverCount: 3,
      calendarLink: 'https://cal.example.com/slot',
      hourlyRateUsd: 200,
      partnerScope: ['SOLUTIONING'],
    }),
  ).toBe(23);
});

test('each signal contributes its documented weight', () => {
  expect(completenessScore(base)).toBe(0);
  expect(completenessScore({ ...base, description: 'x'.repeat(120) })).toBe(2);
  expect(completenessScore({ ...base, serviceCount: 1 })).toBe(2);
  expect(
    completenessScore({ ...base, profilePictureUrl: 'https://x.example/p' }),
  ).toBe(1);
  expect(
    completenessScore({ ...base, calendarLink: 'https://cal.example/s' }),
  ).toBe(1);
  expect(completenessScore({ ...base, hourlyRateUsd: 200 })).toBe(1);
  expect(completenessScore({ ...base, projectBudgetMinUsd: 5000 })).toBe(1);
  expect(completenessScore({ ...base, partnerScope: ['SOLUTIONING'] })).toBe(1);
});

test('unused portfolio and client arrays no longer score', () => {
  const withLegacyArrays = {
    ...base,
    portfolio: [
      {
        client: 'Acme',
        title: 'A case study',
        body: '',
        imageUrl: null,
        link: null,
      },
    ],
    clients: [{ name: 'Acme', logoUrl: null }],
    services: [{ title: 'Migration', description: 'We migrate' }],
  };

  expect(completenessScore(withLegacyArrays)).toBe(completenessScore(base));
});
