---
title: React Compiler writes your useMemo now. What it does and what it misses
topic: react
date: 2026-12-27
excerpt: Version 1.0 is out and Next.js has a switch for it. A look at the code it really produces, and at one common mistake that slips past both the compiler and the linter.
coverAlt: A small panel of code on the left, a blue ring in the middle, and a longer panel with four yellow cubes on the right
metaTitle: React Compiler and useMemo: do you still need it?
metaDescription: React Compiler adds memoization for you, so most useMemo calls can go. See the code it produces, how to turn it on, and the bug it does not catch.
keywords: React Compiler, useMemo, useCallback, React performance, Next.js reactCompiler
---

React runs your component again whenever something changes. Usually that is fast enough. When it is not, we put `useMemo` and `useCallback` around things, forget one dependency, and get a bug that is hard to find.

React Compiler takes over that job. It reads your components while the project is being built and adds the remembering by itself. Version 1.0 came out in October 2025, and it works with React 17 and later.

## What it makes of your code

Here is an ordinary cart, without any `useMemo`:

```tsx
export function Cart({ items, onRemove }) {
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return (
    <section>
      <h2>Total: {total}</h2>
      <List items={items} onRemove={onRemove} />
    </section>
  );
}
```

And this is the beginning of what version 1.0.0 turns it into, only shortened:

```tsx
export function Cart(t0) {
  const $ = _c(10);
  const { items, onRemove } = t0;
  let t1;
  if ($[0] !== items) {
    t1 = items.reduce(_temp, 0);
    $[0] = items;
    $[1] = t1;
  } else {
    t1 = $[1];
  }
  const total = t1;
  // … the same again for the heading, the list and the section
```

`_c(10)` gets ten places to remember things in. The total is calculated again only if `items` is a different array. The heading, the list and the section each get their own check too.

![The cart component split into four parts, total, heading, list and section, each with a small note saying which value makes it run again](/blog/compiler-slots.webp "Ten places for four results. When only onRemove changes, the total and the heading are not touched.")

By hand, hardly anyone would go that far. The compiler can also remember values that come after an early `return`, which hooks cannot do at all.

Does it help? Meta reports up to 12% faster first loads and page changes in its Quest Store, and some interactions more than 2.5 times faster. Your app is not the Quest Store, so measure before and after.

## Turning it on

In Next.js 16 it is ready to use, but off by default:

```bash
npm install -D babel-plugin-react-compiler
```

```ts
// next.config.ts
const nextConfig = {
  reactCompiler: true,
};
```

In a large project you can begin with single components. Set `compilationMode: 'annotation'` and write `'use memo'` at the top of the ones you want.

## The mistake it does not catch

The compiler trusts one rule: **never change props or state directly**. If an array has new contents, it has to be a new array. The code above shows why. It compares `items` with the array from last time. The same array with other contents counts as "nothing changed".

So what happens with this very common line?

```tsx
export function Cart({ items }) {
  items.sort((a, b) => a.price - b.price); // changes the array of the parent
  return <List items={items} />;
}
```

`sort` changes the array it is called on, and this array belongs to somebody else. You would expect an error. In a test with compiler 1.0.0 there was none, and the ESLint plugin (`eslint-plugin-react-hooks` 7.1.1, with the rules Next.js sets up) said nothing about it either. The compiled version still sorts the array each time and passes it on.

The linter does catch other things. In the same test it reported a component that counted its renders in a variable outside, and one that called `Math.random()` while rendering.

The fix is one word. `toSorted` gives back a new array and leaves the old one alone:

```tsx
const sorted = items.toSorted((a, b) => a.price - b.price);
return <List items={sorted} />;
```

Search your project for `.sort(`, `.reverse(`, `.push(` and `.splice(` before you switch the compiler on. Every hit on a prop or on state is a possible "why does the page not update" later.

## Can the old useMemo calls go?

New code does not need them for speed. Old ones may stay, they do no harm, and removing hundreds of them in one go is a risk without a reward.

Two cases remain where you still want to say it yourself: when a value goes into the dependencies of `useEffect` and must not change, and when a library compares by identity.

And no compiler helps against loading 5,000 rows, a huge picture, or [a hundred database queries](/blog/laravel-n-plus-1) behind one page. Look at those first.

## Sources

- [React Compiler v1.0](https://react.dev/blog/2025/10/07/react-compiler-1), the announcement with Meta's numbers
- [reactCompiler in Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler)
- [The rule about changing props and state](https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability)
