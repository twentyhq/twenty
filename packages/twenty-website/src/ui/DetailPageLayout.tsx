import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

import {
  HERO_COMPOSITION,
  mediaUp,
  MENU_HEIGHT_PX,
  RHYTHM,
  spacing,
} from '@/tokens';

import { DETAIL_MARK_SIZE_PX } from './detail-mark-size-px';
import { SectionShell } from './SectionShell';
import { SectionStack } from './SectionStack';

const CoverRoom = styled.div`
  height: ${spacing(50)};
  position: relative;

  ${mediaUp('md')} {
    height: ${spacing(100)};
  }
`;

const Mark = styled.div`
  bottom: 0;
  left: 0;
  position: absolute;
  transform: translateY(50%);
`;

const Header = styled.div`
  margin-top: calc(
    ${DETAIL_MARK_SIZE_PX / 2}px + ${spacing(6)} -
      ${spacing(RHYTHM.section.top.base)}
  );
  max-width: ${HERO_COMPOSITION.bodyMeasurePx}px;

  ${mediaUp('md')} {
    margin-top: calc(
      ${DETAIL_MARK_SIZE_PX / 2}px + ${spacing(6)} -
        ${spacing(RHYTHM.section.top.md)}
    );
  }

  & > * + * {
    margin-top: ${spacing(2)};
  }
`;

const HeaderAction = styled.div`
  && {
    margin-top: ${spacing(6)};
  }

  ${mediaUp('md')} {
    display: none;
  }
`;

const SideAction = styled.div`
  display: none;

  ${mediaUp('md')} {
    display: block;
  }
`;

const Columns = styled.div`
  display: grid;
  gap: ${spacing(12)};

  ${mediaUp('md')} {
    align-items: start;
    gap: ${spacing(16)};
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }
`;

const Main = styled.div`
  min-width: 0;

  & > * + * {
    margin-top: ${spacing(16)};
  }
`;

const Side = styled.aside`
  & > * + * {
    margin-top: ${spacing(8)};
  }

  ${mediaUp('md')} {
    position: sticky;
    top: calc(${MENU_HEIGHT_PX}px + ${spacing(8)});
  }
`;

type DetailPageLayoutProps = {
  action: ReactNode;
  background: ReactNode;
  bandScheme: 'light' | 'dark';
  footer?: ReactNode;
  heading: ReactNode;
  main: ReactNode;
  mark: ReactNode;
  side: ReactNode;
  sideLabel?: string;
};

export function DetailPageLayout({
  action,
  background,
  bandScheme,
  footer,
  heading,
  main,
  mark,
  side,
  sideLabel,
}: DetailPageLayoutProps) {
  return (
    <>
      <SectionShell
        background={background}
        fullBleedBackground
        rhythm="flush"
        scheme={bandScheme}
      >
        <CoverRoom>
          <Mark>{mark}</Mark>
        </CoverRoom>
      </SectionShell>
      <SectionShell connectsUp rhythm="section" scheme="light">
        <SectionStack>
          <Header>
            {heading}
            <HeaderAction>{action}</HeaderAction>
          </Header>
          <Columns>
            <Main>{main}</Main>
            <Side aria-label={sideLabel}>
              <SideAction>{action}</SideAction>
              {side}
            </Side>
          </Columns>
          {footer}
        </SectionStack>
      </SectionShell>
    </>
  );
}
