import { isNonEmptyString, isString } from '@sniptt/guards';
import { type EmailDocumentNode, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

import { HTML_IMAGE_SRC_PATTERN } from 'src/modules/emailing/constants/html-image-src-pattern.constant';
import { type CampaignImage } from 'src/modules/emailing/types/campaign-image.type';
import { decodeHtmlAttributeUrl } from 'src/modules/emailing/utils/decode-html-attribute-url.util';

type CampaignImageTransformer = (image: CampaignImage) => CampaignImage;

const transformHtmlImages = ({
  html,
  transformImage,
}: {
  html: string;
  transformImage: CampaignImageTransformer;
}): string =>
  html.replace(
    HTML_IMAGE_SRC_PATTERN,
    (imageTag: string, prefix: string, quote: string, rawSrc: string) => {
      const src = decodeHtmlAttributeUrl(rawSrc);
      const transformedImage = transformImage({ fileId: null, src });

      return transformedImage.src === src
        ? imageTag
        : `${prefix}${quote}${transformedImage.src}${quote}`;
    },
  );

export const transformCampaignImages = ({
  nodes,
  transformImage,
}: {
  nodes: EmailDocumentNode[];
  transformImage: CampaignImageTransformer;
}): EmailDocumentNode[] =>
  nodes.map((node) => {
    switch (node.type) {
      case TIPTAP_NODE_TYPES.IMAGE: {
        const fileId = node.attrs?.fileId;
        const src = node.attrs?.src;

        return {
          ...node,
          attrs: {
            ...node.attrs,
            ...transformImage({
              fileId: isNonEmptyString(fileId) ? fileId : null,
              src: isString(src) ? src : '',
            }),
          },
        };
      }
      case TIPTAP_NODE_TYPES.HTML:
      case TIPTAP_NODE_TYPES.HTML_DOCUMENT: {
        const html = node.attrs?.html;

        return isString(html)
          ? {
              ...node,
              attrs: {
                ...node.attrs,
                html: transformHtmlImages({ html, transformImage }),
              },
            }
          : node;
      }
      default:
        return {
          ...node,
          ...(node.content && {
            content: transformCampaignImages({
              nodes: node.content,
              transformImage,
            }),
          }),
        };
    }
  });
