---
title: What happens inside an AI when it "thinks"?
topic: ai
date: 2026-12-27
excerpt: It has no brain cells and no inner voice that we know of. But researchers can now watch parts of the process, and what they found is stranger than "it just guesses the next word".
coverAlt: Columns of blue dots joined by thin lines. One bright path leads from a question mark on the left to the word rabbit on the right
metaTitle: How does AI think? What researchers found inside
metaDescription: How does AI think? It plans rhymes ahead, adds numbers in two ways at once and explains itself wrongly. What researchers saw inside a language model.
keywords: how does AI think, how language models work, AI interpretability, next word prediction, AI reasoning
---

People ask how AI think, and the usual reply is "it only predicts the next word". That is true, and it explains about as much as saying a chess player only moves pieces. The question is how it picks the word.

## The loop that never changes

When you send a message, this happens:

1. Your text is cut into pieces called [tokens](/blog/why-ai-miscounts-letters).
2. Each piece becomes a long list of numbers.
3. The lists go through many layers. In each layer, every piece looks at the others and changes a little. "Bank" next to "river" moves one way, "bank" next to "loan" another.
4. At the end comes a score for every possible next piece. One is chosen.
5. That piece is added to the text, and everything starts again.

An answer of 300 words means going through this loop several hundred times. Nothing in the model is rewritten while you chat. It has no memory of you between two messages except the text itself, which is sent along again each time.

![Five steps in a circle: text, pieces, numbers, layers, next piece, with an arrow back to the beginning](/blog/next-word-loop.webp "One round of the loop gives one piece of text. A long answer is hundreds of rounds.")

The numbers in those layers were set during training, by adjusting them over and over until the predictions got better. No engineer wrote a rule like "Dhaka is the capital of Bangladesh". That is why even the people who build these systems have to study them like biologists study a cell.

## Looking inside

In March 2025, Anthropic published a study of one of its own models, Claude 3.5 Haiku. The researchers traced which internal features switched on while it worked, and then changed some of them to see what happened. Three results stand out.

### It plans ahead

They asked for a rhyming second line after "He saw a carrot and had to grab it". The team expected the model to write along and hunt for a rhyme at the end. It did the opposite. Before starting the line it already had "rabbit" in mind, and wrote toward it. When they suppressed the idea of "rabbit", it wrote a line that ends in "habit" instead.

### It adds in its own way

For 36 + 59 it does not do what we learned at school. One path works out roughly how big the answer is. Another works out only the last digit, which is 5. Together they give 95.

![Two paths from 36 plus 59: one finds that the answer is in the nineties, the other that it ends in 5, and both join in 95](/blog/two-ways-to-add.webp "A rough size and an exact last digit, worked out side by side.")

Then comes the funny part. Ask the model how it did it, and it describes the school method with the carried 1. It explains how people do it, because that is what it has read. Its explanation is not a report of what happened inside.

### It has ideas without a language

Ask for the opposite of "small" in English, French or Chinese, and many of the same internal features light up. The answer is found first and put into a language afterwards.

## Is that thinking?

It has some of the parts: steps in between, a plan, ideas that connect. When asked for the capital of the state that Dallas is in, the model first activates "Texas" and then gets to "Austin". When the researchers replaced the idea of Texas with California, the answer became "Sacramento". So the step in the middle is real and does work.

Other parts look nothing like a brain. A brain learns while it lives, gets tired, and runs on roughly the power of a light bulb. A model is [a file on a computer in a data center](/blog/what-an-ai-looks-like) that is used by a great many people at once and stays exactly the same.

The researchers are careful as well. They say their method shows only a small part of what goes on, even for short questions, and that it takes hours of human work to follow the circuits behind a few dozen words.

## What to do with this

When a model shows its "reasoning", read it as useful notes and not as a recording. A second Anthropic study tested this directly. Models were given hints, used them, and often left out in their written reasoning that they had done so.

If an answer matters, check the answer. A confident explanation next to it proves little.

## Sources

- [Tracing the thoughts of a large language model](https://www.anthropic.com/research/tracing-thoughts-language-model), Anthropic, March 2025
- [Reasoning models don't always say what they think](https://www.anthropic.com/research/reasoning-models-dont-say-think), Anthropic
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762), the 2017 paper behind the layers described above
