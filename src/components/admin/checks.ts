import { countWords, findHeadings } from '@/lib/markdown';
import type { PostInput } from '@/app/admin/actions';

export const TITLE_LIMIT = 60;
export const DESCRIPTION_LIMIT = 160;

/** What helps an article to be found. Each is a hint, none stops it from being published. */
export function checkSeo(post: Omit<PostInput, 'id' | 'status'>): { good: boolean; text: string }[] {
  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt;
  const main = post.keywords[0]?.toLowerCase() ?? '';
  const words = countWords(post.body);
  const pictures = [...post.body.matchAll(/!\[([^\]]*)\]\(/g)];
  const start = post.body.slice(0, 900).toLowerCase();
  return [
    { good: !!main, text: main ? `Main keyword: ${post.keywords[0]}` : 'Add keywords. The first one is the main one' },
    { good: !!main && title.toLowerCase().includes(main), text: 'The main keyword is in the title' },
    { good: !!main && start.includes(main), text: 'The main keyword is near the start of the text' },
    { good: title.length >= 20 && title.length <= TITLE_LIMIT, text: `The title for Google has 20 to ${TITLE_LIMIT} characters (${title.length} now)` },
    { good: description.length >= 80 && description.length <= DESCRIPTION_LIMIT, text: `The description has 80 to ${DESCRIPTION_LIMIT} characters (${description.length} now)` },
    { good: words >= 400, text: `The text has at least 400 words (${words} now)` },
    { good: findHeadings(post.body).length >= 2, text: 'At least two headings divide the text' },
    { good: !!post.coverAlt && pictures.every(([, alt]) => alt.trim()), text: 'Every picture says what is on it' },
    { good: /\]\(\/(blog|#)/.test(post.body), text: 'It links to another page of this site' },
    { good: /\]\(https?:/.test(post.body), text: 'It links to a source' },
  ];
}
