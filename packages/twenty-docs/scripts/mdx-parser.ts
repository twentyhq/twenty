import { mdxJsxFromMarkdown } from 'mdast-util-mdx-jsx';
import { mdxJsx } from 'micromark-extension-mdx-jsx';
import { mdxMd } from 'micromark-extension-mdx-md';
import remarkFrontmatter from 'remark-frontmatter';
import remarkParse from 'remark-parse';
import { type Processor, unified } from 'unified';

function remarkMdxJsxWithoutAcorn(this: Processor) {
  const data = this.data();

  (data.micromarkExtensions ??= []).push(mdxJsx(), mdxMd());
  (data.fromMarkdownExtensions ??= []).push(mdxJsxFromMarkdown());
}

export const mdxParser = unified()
  .use(remarkParse)
  .use(remarkFrontmatter)
  .use(remarkMdxJsxWithoutAcorn);
