---
title: The bug that only showed up on a real phone
topic: bugs
date: 2026-12-27
excerpt: The home page of this site looked right on two test sizes and wrong on an ordinary phone. The cause was a CSS mistake that is easy to make and easy to miss.
coverAlt: Three phones of different height. On the middle one, the red headline and the text lie on top of each other
metaTitle: CSS svh and overlapping text on phones: a real bug
metaDescription: Text overlapped on a real phone although two test sizes were fine. How CSS svh, vh and dvh differ, why it happened here, and how to test for it.
keywords: CSS svh, 100vh mobile, overlapping text mobile, dvh vs svh, responsive testing
---

The first screen of this website has a headline, a portrait and, below it, a few lines of text with buttons. On a phone all of that has to fit in one screen, so the layout is measured in CSS `svh`.

It was checked at two sizes, 844 and 640 pixels high. Both were fine. Then a real phone showed the text printed across the headline.

## Which height does a phone have?

Longer than you think, and shorter too. The address bar of the browser takes away part of the screen, and it disappears when you scroll. So there are three answers:

| Unit | What it measures |
| --- | --- |
| `100lvh` | the large screen, with the address bar hidden |
| `100svh` | the small screen, with the address bar visible |
| `100dvh` | whatever it is at the moment, so it changes while you scroll |

The old `100vh` equals the large one on phones. That is why a button at the bottom of a `100vh` section is often hidden behind the bar.

For a first screen `svh` is the right choice, because that is what people see when the page opens. The choice of the unit was not the problem here.

The phone in question is 393 pixels wide, and about 752 pixels were left for the page. That lies between the two sizes that were tested. Nobody had looked there.

## Two blocks that did not know each other

The simplified CSS looked like this. Both blocks sit in the lower part of the screen, whose height is `--b`:

```css
.hero {
  --b: max(260px, 39svh);
}
.headline {
  position: absolute;
  bottom: calc(var(--b) - 110px); /* hangs from the top of the lower part */
}
.details {
  position: absolute;
  bottom: max(18px, 4.5svh); /* stands on the bottom of the screen */
}
```

Look at who decides the distance between the two. Nobody does. One is placed from above, the other from below, and the gap is whatever remains.

![Three phones, 640, 752 and 844 pixels high. The gap between headline and text is positive on the first and last and negative on the middle one](/blog/three-phone-heights.webp "Both tested sizes left a gap. The size in between did not.")

At 844 pixels, 39% of the height is 329 pixels, which is enough. At 640 a separate rule for short screens stepped in and made things smaller. At 752 there was no special rule, and 39% gives only 293 pixels. The headline, the text and the buttons needed more than that.

## The fix: ask for the space you need

The new version writes down how much room the content takes, and never goes below it:

```css
.hero {
  /* what the words and buttons need on a phone */
  --words: calc(224px + min(18.4vw, 126px));
  --b: max(var(--words), 39svh);
}
```

The `18.4vw` part is there because the headline grows with the width of the phone. When the screen is taller than necessary, the extra space is shared out above and below. The buttons also became a little smaller, from 52 to 46 pixels, and most of the special rule for short screens could go.

At 393 by 752 the gap is now 13 pixels. It is not a big number, but it is one that somebody decided.

If you can, let the browser do this for you. Put both blocks in one flex or grid container with a `gap`, and they cannot overlap at all. Absolute positions were needed here because the parts move separately while you scroll.

## How to find this kind of bug

1. **Test between the sizes, too.** Drag the window slowly from 600 to 950 pixels in height and watch. It takes a minute.
2. **Measure instead of looking.** This is how the page is checked now, at many sizes in one go:

```ts
const box = (selector) => document.querySelector(selector).getBoundingClientRect();
const gap = box('.details').top - box('.headline').bottom;
console.log(innerWidth, innerHeight, gap); // negative means they overlap
```

3. **Be suspicious when `top` and `bottom` meet.** If one thing is fixed at the top and another at the bottom, ask what happens when the screen is 100 pixels shorter.
4. **Open it on a real phone.** The preview in the browser tools has no address bar unless you subtract it yourself.

It was a small bug, and it sat on the first thing any visitor sees.

## Sources

- [The large, small, and dynamic viewport units](https://web.dev/blog/viewport-units), web.dev
- [Length units in CSS](https://developer.mozilla.org/en-US/docs/Web/CSS/length), MDN
- The [home page of this site](/), where you can try it on your own phone

Another one that is easy to miss: [the hidden database queries in Laravel](/blog/laravel-n-plus-1).
