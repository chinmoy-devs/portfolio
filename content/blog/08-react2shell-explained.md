---
title: React2Shell: how one request could take over a Next.js server
topic: bugs
date: 2026-12-27
excerpt: In December 2025, React got a security hole with the highest score there is. What went wrong, who was affected, and how to find out in two minutes whether your site is safe today.
coverAlt: A sealed envelope flies toward a dark server with one red glowing slot. A terminal below it shows the user root
metaTitle: React2Shell (CVE-2025-55182) explained simply
metaDescription: React2Shell let anyone run code on a Next.js server with one request. How CVE-2025-55182 worked, which versions are safe, and how to check yours.
keywords: React2Shell, CVE-2025-55182, Next.js security, React Server Components, Next.js update
---

On 3 December 2025 the React team published a short post with a clear message: update now. The hole, called React2Shell and registered as CVE-2025-55182, was rated 10 out of 10. There is nothing above that.

Anyone on the internet could send one prepared request to a server and run their own program there. No account, no password, no click by a user.

## What was broken

Since React 19, a component can call a function that runs on the server, almost like a normal function:

```tsx
'use server';

export async function addToCart(productId: string) {
  await db.cart.add(productId);
}
```

For this to work, the browser has to send the arguments to the server. React packs them into its own text format, and on the other side React unpacks them and calls the function.

The mistake was in the unpacking. The server believed too much of what the text said about itself. A prepared text could make it reach things that were never meant to be reachable, and in the end run code.

![Four steps: a request arrives, React unpacks it, the prepared text reaches further than it should, and foreign code runs on the server](/blog/react2shell-steps.webp "The code of the site is never at fault here. The trouble happens before it is called.")

This kind of mistake is old. PHP had it with `unserialize`, Java with its object streams. Whenever a program rebuilds objects out of text from a stranger, it is a dangerous place.

The worst part was who was affected. The post says it directly: even an app without any server functions could be open, as long as it supported React Server Components. For Next.js that means the App Router, so most new projects.

## Which versions

The hole was in the `react-server-dom-*` packages 19.0, 19.1.0, 19.1.1 and 19.2.0. Next.js brings its own copy, so for a Next.js site you look at the version of Next.js.

| Your Next.js | First version with the fix |
| --- | --- |
| 15.0 | 15.0.5 |
| 15.1 | 15.1.9 |
| 15.2 | 15.2.6 |
| 15.3 | 15.3.6 |
| 15.4 | 15.4.8 |
| 15.5 | 15.5.7 |
| 16.0 | 16.0.7 |

**Do not stop at these.** People looked closer at the same code afterwards and found more: two ways to take a server down, one that shows source code, and in January 2026 another one. New fixes came again in December 2026. Today, versions **16.5.2** and **15.5.31** or newer are what you want.

## Check yours

In the folder of the project:

```bash
npx next --version
```

If it is too old:

```bash
npm install next@latest
npm run build
```

Then put it online. An update that is only on your computer protects nobody.

If your site was open on the internet with an old version in December 2025, treat it as if somebody had been inside. Change the database password and every key the server knew: payment, email, storage. The update closes the door, but it does not take back a key that was copied.

## What to learn from it

**Your own code can be fine and the site still open.** Nobody who was affected had written the mistake. That is why updates belong to running a website, just like paying for the domain.

**Hosting helps, but only for a while.** Some providers blocked the known attack requests before they arrived. React's post says clearly not to rely on that.

**Decide who does it.** Many small sites are built, handed over, and never touched again. If you build for clients, agree on who updates it and how often. If you are the client, ask.

A free way to hear about these things: turn on Dependabot in the settings of your GitHub repository. It writes to you when a package you use has a known hole.

PHP projects had their own story of this kind in the same year: Livewire 3, a popular package for Laravel, had a hole that let strangers run commands. It was fixed in 3.6.4.

## Sources

- [Critical security vulnerability in React Server Components](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components), React
- [CVE-2025-66478](https://nextjs.org/blog/CVE-2025-66478), the versions for Next.js
- [Security release of December 2026](https://nextjs.org/blog/december-2026-security-release), Next.js
- [The advisory for Livewire](https://github.com/livewire/livewire/security/advisories/GHSA-29cq-5w36-x7w3)

More on the current version: [what changed from Next.js 16.0 to 16.5](/blog/nextjs-16-in-one-year).
