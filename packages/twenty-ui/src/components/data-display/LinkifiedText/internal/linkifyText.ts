import { isNonEmptyString } from '@sniptt/guards';

type LinkifiedTextSegment = {
  type: 'text' | 'link';
  content: string;
};

const URL_REGEX = /https?:\/\/[^\s<>[\]]+[^\s<>[\].,;:!?)]/g;

export const linkifyText = (text: string): LinkifiedTextSegment[] => {
  if (!text.includes('http')) {
    return isNonEmptyString(text) ? [{ type: 'text', content: text }] : [];
  }

  const segments: LinkifiedTextSegment[] = [];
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
