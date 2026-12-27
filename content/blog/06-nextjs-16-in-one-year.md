---
title: Next.js 16, one year later: what changed up to 16.5
topic: react
date: 2026-12-27
excerpt: Five releases, a new default for caching, and a date for the end of webpack. What matters in Next.js 16 if you have a running project and little time.
coverAlt: Six steps going up, marked 16.0 to 16.5. The last one is blue and has a black cube with an N on it
metaTitle: Next.js 16 to 16.5: what changed and what to do
metaDescription: Next.js 16.5 builds faster and webpack ends in Next.js 17. What changed since 16.0, which security version you need, and what to do now.
keywords: Next.js 16, Next.js 16.5, Turbopack, Cache Components, Next.js 17
---

Next.js 16 came out in October 2025. Since then the team has added a lot in the small releases, and some of it decides how your project will look in 2027. Here is the short version, taken from the official posts.

## If you only do one thing: update

On 15 December 2026 the team released fixes for eight security problems, five of them rated high. One could send secret credentials of the hosting platform to an attacker through a redirect in a Server Action. Three others could take a server down.

The fixed versions are **16.5.2** and **15.5.31**. Check what you have and update:

```bash
npx next --version
npm install next@latest
```

Why this is not something for "later" is a story of its own: [React2Shell, the bug that ran code on other people's servers](/blog/react2shell-explained).

## Turbopack is the only way forward

Turbopack is the program that turns your code into the files a browser loads. It has been the default since 16.0. On 16 December 2026 the team announced the next step: **Next.js 17 will remove webpack**, and it is planned for early 2027.

They published numbers with it. In the month before, 90.4% of production builds on Next.js 16 already used Turbopack. For projects that ran both, build time fell by 70% on a machine with 4 cores.

![Two pairs of bars: compiling Vercel's dashboard took 183 seconds in 16.4.6 and 44 seconds in 16.5.0](/blog/next-build-times.webp "Vercel's own test on its dashboard, a very large app. Yours will give other numbers.")

What that means for you:

- **No `webpack` function in your `next.config`?** Then remove `--webpack` from your scripts if it is there. That is probably all.
- **A custom webpack setup?** Turbopack supports most loaders. There is a migration guide, and Next.js 16 gets security fixes until late 2028, so nobody has to rush.

## Caching is now something you ask for

Earlier versions cached a lot without telling you. Many developers met the result as "I changed the price and the page still shows the old one".

With Cache Components it is the other way around. Everything runs fresh for each request, unless you say otherwise:

```tsx
import { cacheLife } from 'next/cache';

async function Products() {
  'use cache';
  cacheLife('hours');

  const products = await db.products.findMany();
  return <ProductList products={products} />;
}
```

The parts with `'use cache'` are kept, the rest is loaded while the visitor already sees the page. Since 16.4 new projects have this switched on, and it will be the default in Next.js 17. In an older project you turn it on with `cacheComponents: true`. Do it on a branch, because the build will point out every place that has to be decided.

16.5 adds something useful for `'use cache: remote'`: a new deployment no longer empties the cache, as long as the code of that function did not change.

## Smaller things worth knowing

- **`middleware.ts` is now `proxy.ts`.** The logic is the same. The old name still works but will be removed. Do not use it as the only place that checks a login. The team says plainly that Proxy is no security boundary. Check again where the data is read.
- **Less memory while developing.** 16.3 cut it by up to 90% in long sessions. You notice that at once on a computer with 8 GB.
- **React 19.3 is included since 16.4.** It brings `<ViewTransition>`, which animates elements between two states with a few lines.
- **`next build --analyze`** shows what makes your JavaScript big, with the same build that goes online.

## A sensible order

1. Update to the newest 16.5 and put it online.
2. Remove `--webpack` and see if the build still works.
3. Rename `middleware.ts` to `proxy.ts`.
4. Try Cache Components on a branch, when you have a quiet week.

The first one takes ten minutes. The others can wait until after it.

## Sources

- [Next.js 16](https://nextjs.org/blog/next-16), [16.3](https://nextjs.org/blog/next-16-3), [16.4](https://nextjs.org/blog/next-16-4) and [16.5](https://nextjs.org/blog/next-16-5)
- [Security release of December 2026](https://nextjs.org/blog/december-2026-security-release)
- [Deprecating webpack support](https://nextjs.org/blog/deprecating-webpack-support-as-nextjs-moves-to-turbopack)
- [React 19.3](https://react.dev/blog/2026/09/09/react-19-3)
