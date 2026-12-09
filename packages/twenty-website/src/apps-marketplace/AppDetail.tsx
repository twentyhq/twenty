import { msg, plural } from '@lingui/core/macro';
import { styled } from '@linaria/react';
import {
  IconBug,
  IconCode,
  IconDatabase,
  IconDownload,
  IconFileText,
  IconKey,
  IconLayout,
  IconMail,
  IconRobot,
  IconWorldWww,
  ArrowUpRight,
} from '@/icons';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { SITE_URLS } from '@/platform/site-urls';
import {
  fontFamily,
  semanticColor,
  spacing,
  typeRampDeclarations,
} from '@/tokens';
import {
  BackLink,
  Button,
  DETAIL_MARK_SIZE_PX,
  DetailPageLayout,
  DetailSideGroup,
  DetailSideLink,
  FactRow,
  Body,
  Heading,
  Signoff,
} from '@/ui';

import { AppCards } from './AppCards';
import { AppIcon } from './AppIcon';
import { AppStory } from './AppStory';
import { leadSentence } from './lead-sentence';
import { buildAppInstallUrl } from './build-app-install-url';
import { stripLeadingMarkdownTitle } from './strip-leading-markdown-title';
import {
  type MarketplaceApp,
  type MarketplaceAppDetail,
} from './marketplace-app';

// The backdrop twenty-cli draws under the covers it generates: the band of an
// app that ships no image.
const DEFAULT_COVER_URL = '/images/apps/default-cover.png';

const CoverImage = styled.img`
  border-bottom: 1px solid ${semanticColor.line};
  height: 100%;
  inset: 0;
  object-fit: cover;
  object-position: center top;
  position: absolute;
  width: 100%;
`;

// One value list per field, at the value's size: what install adds reads
// like the rest of the column (label, then values).
const ValueList = styled.ul`
  color: ${semanticColor.ink};
  font-family: ${fontFamily('sans')};
  ${typeRampDeclarations('bodySm')}
  list-style: none;
  padding: 0;

  & > li {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  & > li + li {
    margin-top: ${spacing(1.5)};
  }
`;

const SHOWN_NAMES = 3;
// Developer names (slack-home-opened) are counted, never shown.
const isReadableLabel = (label: string) => !/^[a-z0-9_-]+$/.test(label);

const RELATED_COUNT = 3;

const Related = styled.div`
  & > * + * {
    margin-top: ${spacing(4)};
  }
`;

const firstSentence = (text: string) => leadSentence(text).toLowerCase();

// The tagline already sits under the name. A README that opens on the same
// sentence, or on its own one-line pitch in bold before its first heading
// ("**Your Granola meeting summaries…, right inside your CRM.**"), would say
// it twice: that opening goes.
const isBoldPitch = (block: string) => /^\*\*[^*\n]+\*\*$/.test(block.trim());

// Markdown reduced to its words: links to their text, no emphasis or code
// marks, lower case.
const plainText = (markdown: string) =>
  markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .trim()
    .toLowerCase();

const dropRepeatedLede = (markdown: string, tagline: string) => {
  const body = stripLeadingMarkdownTitle(markdown).trimStart();
  const [lede, ...rest] = body.split(/\n\s*\n/);

  if (!isDefined(lede) || rest.length === 0) {
    return markdown;
  }

  // the opening starts with the tagline's first sentence, links and
  // emphasis aside ("Structured web search powered by [Exa](…), …")
  const taglineLede = plainText(firstSentence(tagline)).replace(/[.!?]$/, '');
  const repeatsTagline =
    isNonEmptyString(taglineLede) && plainText(lede).startsWith(taglineLede);
  const isPitchBeforeHeading =
    isBoldPitch(lede) && rest[0]?.trimStart().startsWith('#') === true;

  return repeatsTagline || isPitchBeforeHeading ? rest.join('\n\n') : markdown;
};

const counted = (count: number, label: string) => (count === 0 ? [] : [label]);

type AppDetailProps = {
  app: MarketplaceAppDetail;
  apps: readonly MarketplaceApp[];
  locale: string;
};

export function AppDetail({ app, apps, locale }: AppDetailProps) {
  const i18n = getServerI18n();
  const { content, installCount } = app;
  const others = apps.filter((candidate) => candidate.slug !== app.slug);
  const related = [
    ...others.filter((candidate) => candidate.category === app.category),
    ...others.filter((candidate) => candidate.category !== app.category),
  ].slice(0, RELATED_COUNT);
  const installs = isDefined(installCount)
    ? new Intl.NumberFormat(locale).format(installCount)
    : undefined;

  const install = (
    <Button
      href={buildAppInstallUrl(app.universalIdentifier)}
      label={i18n._(msg`Install app`)}
      variant="filled"
    />
  );

  const overview = (
    <>
      {isDefined(app.aboutDescription) ? (
        <AppStory
          markdown={dropRepeatedLede(app.aboutDescription, app.tagline)}
        />
      ) : (
        <Body muted size="sm">
          {app.tagline}
        </Body>
      )}
    </>
  );

  const cover = app.screenshots[0] ?? app.coverUrl;
  const names = (labels: readonly string[] = []) =>
    labels.filter(isReadableLabel);
  const fieldCount = content.fields?.length ?? 0;
  const functionCount = content.logicFunctions?.length ?? 0;
  const addsSections = [
    {
      id: 'data',
      icon: IconDatabase,
      title: i18n._(msg`Data`),
      lines: [
        ...names(content.objects),
        ...counted(
          fieldCount,
          i18n._(
            msg`${plural(fieldCount, { one: '# field', other: '# fields' })}`,
          ),
        ),
      ],
    },
    {
      id: 'interface',
      icon: IconLayout,
      title: i18n._(msg`Interface`),
      lines: [
        ...new Set(
          names([...(content.views ?? []), ...(content.frontComponents ?? [])]),
        ),
      ],
    },
    {
      id: 'automation',
      icon: IconRobot,
      title: i18n._(msg`Automation and AI`),
      lines: [
        ...names(content.agents),
        ...names(content.skills),
        ...names(content.workflows),
        ...counted(
          functionCount,
          i18n._(
            msg`${plural(functionCount, {
              one: '# function',
              other: '# functions',
            })}`,
          ),
        ),
      ],
    },
    {
      id: 'access',
      icon: IconKey,
      title: i18n._(msg`Access`),
      lines: [
        ...(content.connectionProviders ?? []).map((provider) =>
          i18n._(msg`Connects to ${provider}`),
        ),
        ...(content.roles ?? []),
      ],
    },
  ].filter((section) => section.lines.length > 0);

  return (
    <>
      <DetailPageLayout
        action={install}
        background={<CoverImage alt="" src={cover ?? DEFAULT_COVER_URL} />}
        bandScheme="light"
        footer={
          <>
            {related.length > 0 && (
              <Related>
                <Heading as="h2" size="sm" weight="light">
                  {i18n._(msg`You might also like`)}
                </Heading>
                <AppCards apps={related} />
              </Related>
            )}
          </>
        }
        heading={
          <>
            <BackLink href="/apps">{i18n._(msg`All apps`)}</BackLink>
            <Heading as="h1" size="md" weight="light" wrap="normal">
              {app.name}
            </Heading>
            {/* The tagline's first sentence: the whole one runs to 260
                characters, and the overview says the rest. */}
            <Body muted size="sm">
              {leadSentence(app.tagline)}
            </Body>
          </>
        }
        main={<>{overview}</>}
        mark={<AppIcon app={app} sizePx={DETAIL_MARK_SIZE_PX} />}
        side={
          <>
            <DetailSideGroup>
              <FactRow icon={IconCode} label={i18n._(msg`Developer`)}>
                <Body size="sm">{i18n._(msg`By ${app.author}`)}</Body>
              </FactRow>
              {isDefined(installCount) && (
                <FactRow icon={IconDownload} label={i18n._(msg`Installed by`)}>
                  <Body size="sm">
                    {i18n._(
                      msg`${plural(installCount, {
                        one: `Installed by ${installs} workspace`,
                        other: `Installed by ${installs} workspaces`,
                      })}`,
                    )}
                  </Body>
                </FactRow>
              )}
            </DetailSideGroup>

            {addsSections.length > 0 && (
              <DetailSideGroup>
                {addsSections.map((section) => {
                  const lines = [...new Set(section.lines)];

                  return (
                    <FactRow
                      icon={section.icon}
                      key={section.id}
                      label={section.title}
                    >
                      <ValueList>
                        {lines.slice(0, SHOWN_NAMES).map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                        {lines.length > SHOWN_NAMES && (
                          <li>
                            {i18n._(msg`+${lines.length - SHOWN_NAMES} more`)}
                          </li>
                        )}
                      </ValueList>
                    </FactRow>
                  );
                })}
              </DetailSideGroup>
            )}

            {[
              app.websiteUrl,
              app.termsUrl,
              app.issueReportUrl,
              app.emailSupport,
            ].some(isDefined) && (
              <DetailSideGroup aria-label={i18n._(msg`Resources`)} role="group">
                {isDefined(app.websiteUrl) && (
                  <FactRow icon={IconWorldWww} label={i18n._(msg`Website`)}>
                    <DetailSideLink href={app.websiteUrl}>
                      {i18n._(msg`Website`)}
                      <ArrowUpRight />
                    </DetailSideLink>
                  </FactRow>
                )}
                {isDefined(app.termsUrl) && (
                  <FactRow icon={IconFileText} label={i18n._(msg`Terms`)}>
                    <DetailSideLink href={app.termsUrl}>
                      {i18n._(msg`Terms`)}
                      <ArrowUpRight />
                    </DetailSideLink>
                  </FactRow>
                )}
                {isDefined(app.issueReportUrl) && (
                  <FactRow icon={IconBug} label={i18n._(msg`Report an issue`)}>
                    <DetailSideLink href={app.issueReportUrl}>
                      {i18n._(msg`Report an issue`)}
                      <ArrowUpRight />
                    </DetailSideLink>
                  </FactRow>
                )}
                {isDefined(app.emailSupport) && (
                  <FactRow icon={IconMail} label={i18n._(msg`Email support`)}>
                    <DetailSideLink href={`mailto:${app.emailSupport}`}>
                      {i18n._(msg`Email support`)}
                      <ArrowUpRight />
                    </DetailSideLink>
                  </FactRow>
                )}
              </DetailSideGroup>
            )}
          </>
        }
      />

      <Signoff
        body={i18n._(
          msg`Add objects, logic and interface to Twenty, then publish it for every workspace.`,
        )}
        heading={i18n._(msg`Build your own *app*`)}
        scheme="dark"
      >
        <Button
          href={SITE_URLS.docsDevelopers}
          label={i18n._(msg`Read the docs`)}
          variant="filled"
        />
      </Signoff>
    </>
  );
}
