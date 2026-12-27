import { getImageProps } from 'next/image';
import { Marked, Tokens } from 'marked';

const WORDS_PER_MINUTE = 220;

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export const toSlug = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const plain = (markdown: string) =>
  markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*`>|_-]+/g, ' ');

export const countWords = (markdown: string) => plain(markdown).split(/\s+/).filter(Boolean).length;
export const countMinutes = (markdown: string) => Math.max(1, Math.round(countWords(markdown) / WORDS_PER_MINUTE));

/** The headings of the second level, for the table of contents. */
export const findHeadings = (markdown: string) =>
  [...markdown.replace(/```[\s\S]*?```/g, '').matchAll(/^## (.+)$/gm)].map(([, text]) => {
    const label = plain(text).replace(/\s+/g, ' ').trim();
    return { id: toSlug(label), label };
  });

const KEYWORDS =
  'abstract|as|async|await|case|catch|class|const|default|else|enum|export|extends|false|final|finally|fn|for|foreach|from|function|if|implements|import|interface|let|match|namespace|new|null|private|protected|public|readonly|return|static|string|int|bool|array|float|void|throw|true|try|type|use|var|while';
// Comments, strings and words of the language, in this order. `#` is a comment only in a shell
const PARTS = (shell: boolean) =>
  new RegExp(`(${shell ? '#[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/'})|('(?:\\\\.|[^'\\\\\\n])*'|"(?:\\\\.|[^"\\\\\\n])*"|\`[^\`]*\`)|\\b(${KEYWORDS})\\b`, 'g');

function highlight(code: string, language: string) {
  if (!/^(tsx?|jsx?|php|css|bash|sql)$/.test(language)) return escape(code);
  let html = '';
  let end = 0;
  for (const part of code.matchAll(PARTS(language === 'bash'))) {
    const [text, comment, string] = part;
    html += escape(code.slice(end, part.index));
    html += `<span class="${comment ? 'c' : string ? 's' : 'k'}">${escape(text)}</span>`;
    end = part.index + text.length;
  }
  return html + escape(code.slice(end));
}

/** Only addresses that cannot run code. */
const safe = (href: string) => (/^(https?:|mailto:|\/(?!\/)|#)/i.test(href) ? href : '#');

function figure({ href, text, title }: Tokens.Image) {
  const src = safe(href);
  // An uploaded picture has its size in its name
  const [, width, height] = src.match(/-(\d+)x(\d+)\.\w+$/) ?? [, 1600, 1000];
  const image = src.startsWith('/')
    ? getImageProps({ src, alt: '', width: Number(width), height: Number(height), sizes: '(min-width: 900px) 820px, 94vw' }).props
    : { src, srcSet: undefined, sizes: undefined };
  return `<figure><img src="${escape(image.src)}"${image.srcSet ? ` srcset="${escape(image.srcSet)}" sizes="${image.sizes}"` : ''} width="${width}" height="${height}" alt="${escape(text)}" loading="lazy" decoding="async">${
    title ? `<figcaption>${escape(title)}</figcaption>` : ''
  }</figure>`;
}

const marked = new Marked({
  renderer: {
    // HTML in an article is shown as text, so nothing pasted there can run
    html: ({ text }) => escape(text),
    image: figure,
    paragraph(token) {
      const [only, ...rest] = token.tokens;
      return only?.type === 'image' && !rest.length ? figure(only as Tokens.Image) : `<p>${this.parser.parseInline(token.tokens)}</p>`;
    },
    heading({ tokens, depth, text }) {
      const level = Math.max(2, depth); // the title of the page is the only h1
      return `<h${level} id="${toSlug(plain(text))}">${this.parser.parseInline(tokens)}</h${level}>`;
    },
    link({ href, tokens }) {
      const url = safe(href);
      return `<a href="${escape(url)}"${/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : ''}>${this.parser.parseInline(tokens)}</a>`;
    },
    code: ({ text, lang = '' }) => `<pre data-lenis-prevent-wheel-x tabindex="0"><code>${highlight(text, lang)}</code></pre>`,
    table(token) {
      const row = (cells: Tokens.TableCell[], tag: string) =>
        `<tr>${cells.map((cell) => `<${tag}>${this.parser.parseInline(cell.tokens)}</${tag}>`).join('')}</tr>`;
      return `<div class="table"><table><thead>${row(token.header, 'th')}</thead><tbody>${token.rows.map((cells) => row(cells, 'td')).join('')}</tbody></table></div>`;
    },
  },
});

export const toHtml = (markdown: string) => marked.parse(markdown, { async: false });
