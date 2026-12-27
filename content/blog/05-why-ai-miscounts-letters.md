---
title: How many r's are in strawberry? Why AI gets letters wrong
topic: ai
date: 2026-12-27
excerpt: An AI can write a contract but may miscount the letters of a fruit. The reason is that it never gets the letters. The same reason made Bangla text far more expensive than English.
coverAlt: Three colored blocks that read st, raw and berry, with a strawberry on top of the middle one
metaTitle: AI tokens explained: why it miscounts strawberry
metaDescription: What are AI tokens? Why a chatbot miscounts the r's in strawberry, and why the same sentence in Bangla once cost six times more than in English.
keywords: AI tokens, what are tokens, strawberry AI, tokenizer, Bangla AI
---

For a long time there was an easy way to embarrass a chatbot: ask how many r's are in "strawberry". Many answered two. There are three. A child can do it, so why not a machine that writes working code?

Because it is never shown the letters. It is shown **AI tokens**.

## Text arrives in blocks

Before a model reads anything, a small program cuts your text into pieces from a fixed list and replaces every piece with its number. Common words are one piece. Rare words are put together from several.

You can check this yourself, since OpenAI publishes the lists its models use. Here is what the one called `o200k_base`, which came with GPT-4o, does with our fruit:

| Text | Pieces | Numbers |
| --- | --- | --- |
| `strawberry` | st, raw, berry | 302, 1618, 19772 |
| ` strawberry`, with a space before it | one piece | 101830 |
| `Strawberry` | Str, aw, berry | 3504, 1134, 19772 |

In the middle of a sentence the word is simply number 101830. Nothing about that number says it has three r's. The model can only know it the way you know a phone number by heart: because the spelling was written out somewhere in the text it learned from.

![The sentence I ate a strawberry cut into five blocks, with a number below each](/blog/strawberry-tokens.webp "What you write above, what the model gets below.")

Newer models often get it right. They have seen the question many times by now, and some first write the word out letter by letter, which turns one block into ten small ones that can be counted. If you need letters counted, ask for exactly that: "Spell it out first, then count."

## The same sentence in Bangla

Now something that matters more than fruit. The list of pieces is made from a large pile of text, and frequent text gets the good blocks. For years most of that pile was English.

Take "I love my country." and "আমি আমার দেশকে ভালোবাসি।". Same meaning, similar length. The older list, `cl100k_base`, was used by GPT-4. This is how many pieces each needs:

| Sentence | Older list (GPT-4) | Newer list (GPT-4o) |
| --- | --- | --- |
| I love my country. | 5 | 5 |
| আমি আমার দেশকে ভালোবাসি। | 32 | 8 |

![Bars that compare the number of tokens: English needs 5 in both lists, Bangla 32 in the older list and 8 in the newer one](/blog/bangla-tokens.webp "The same sentence. In the older list, the Bangla version was cut into more pieces than it has letters.")

With the older list, the Bangla sentence has more pieces than letters: 32 pieces for 24 characters. Many letters were split into parts that mean nothing alone.

That had real effects. Companies charge per token, so the same message in Bangla cost more than six times as much. It also took longer, and a long document hit the limit of the model earlier. A study in 2023 compared many languages and found differences of up to 15 times.

The newer list closes most of the gap: 8 against 5. If you build something with AI for users in Bangladesh, this is worth measuring before you pick a model. Take real messages, count the tokens, and compare.

## Other odd things it explains

- **Rhymes and word games are hard.** The model gets no sounds and no letters, only blocks.
- **Long numbers go wrong.** A number is cut into groups of digits too, and the groups do not match the places we calculate with.
- **A space can matter.** As the table shows, the word with a space before it is a different block than without.
- **[Pictures](/blog/does-ai-see-images) are cut up as well.** They become square tiles, and each tile counts as a token.

## Try it

The counts in this article come from the JavaScript package `gpt-tokenizer`, which contains OpenAI's published lists:

```ts
import { encode, decode } from 'gpt-tokenizer/encoding/o200k_base';

const pieces = encode('strawberry');
console.log(pieces); // [302, 1618, 19772]
console.log(pieces.map((piece) => decode([piece]))); // ['st', 'raw', 'berry']
```

Other companies use their own lists, so the same text gives other numbers there.

## Sources

- [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer), used for all counts above
- [Language Model Tokenizers Introduce Unfairness Between Languages](https://arxiv.org/abs/2305.15425), the study with the 15 times
- [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909), the 2015 paper behind this way of cutting text
