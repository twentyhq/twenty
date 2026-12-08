import { isNonEmptyString } from '@sniptt/guards';

type AutoLinkTextSegment = {
  type: 'text' | 'link';
  content: string;
};

const URL_REGEX = /https?:\/\/[^\s<>[\]]+[^\s<>[\].,;:!?)]/g;

export const splitTextIntoLinkSegments = (
  text: string,
): AutoLinkTextSegment[] => {
  if (!text.includes('http')) {
    return isNonEmptyString(text) ? [{ type: 'text', content: text }] : [];
  }

  const segments: AutoLinkTextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(URL_REGEX)) {
    const { 0: url, index } = match;

    if (index > lastIndex) {
      segments.push({ type: 'text', content: text.slice(lastIndex, index) });
    }
    segments.push({ type: 'link', content: url });
    lastIndex = index + url.length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return segments;
};
