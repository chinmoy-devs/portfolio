---
title: Does an AI really see a picture, or does it only measure it?
topic: ai
date: 2026-12-27
excerpt: You upload a photo and the chatbot describes it. Between those two moments the photo becomes a long list of numbers. Here is what happens to it, step by step.
coverAlt: A small blue robot built from tiny cubes. On its right side the cubes get large and each one shows a number
metaTitle: How does AI see images? What happens to your photo
metaDescription: How does AI see images? A photo becomes pixel numbers, then patches, then meaning. What an AI gets from a picture, and why it still miscounts circles.
keywords: how does AI see images, AI vision, image patches, vision transformer, visual tokens
---

Send a photo of your lunch to a chatbot and it will tell you there is rice, fish and half a lemon. It looks like seeing. So how does AI see images, when it has no eyes and nobody is looking?

The short answer: it measures first, and what we call seeing is built out of those measurements.

## A photo is already a list of numbers

A digital picture is a grid of tiny squares called pixels. Each pixel holds three numbers, one each for red, green and blue, from 0 to 255. Black is 0, 0, 0. White is 255, 255, 255.

![The glowing eye of the robot as 14 by 9 large pixels, and below it the same pixels as brightness numbers from 20 to 176](/blog/pixels-as-numbers.webp "The eye of the robot above, in 14 by 9 pixels. Below is the brightness of each one. The computer only ever gets the numbers.")

A picture of 1000 by 1000 pixels is one million squares, so three million numbers. That list is everything the machine receives. There is no lemon in it anywhere, only values that happen to be yellowish in one corner.

## The picture is cut into patches

Reading three million numbers one at a time would be slow and pointless, because one pixel means nothing alone. Modern models cut the picture into small square tiles first. The research paper that made this popular in 2020 has the title "An Image is Worth 16x16 Words", because it treats tiles of 16 by 16 pixels the way a language model treats words.

Claude, the model from Anthropic, documents its own version openly: every tile is 28 by 28 pixels and counts as one *visual token*. A picture of 1000 by 1000 pixels needs 36 rows of 36 tiles, which makes 1,296 tokens.

![The robot picture divided by a grid into square tiles, with a row of tiles below it lined up like the words of a sentence](/blog/image-patches.webp "The tiles are read in a row, the way words are read in a sentence.")

Big photos are made smaller before this happens. In Claude's standard tier, a 3840 by 2160 screenshot is reduced to 1456 by 819. That is why small text in a large screenshot often gets misread: by the time the model gets it, the letters are gone. Cropping to the part that matters helps more than asking again.

## From colors to meaning

So far it is only measuring. The next part is where it gets interesting.

Each tile's numbers are multiplied with other numbers the model learned during training. The result is a new list that describes the tile: is there an edge here, does it curve, does it look like fur. Then every tile is compared with every other tile. A round dark tile next to a wet, shiny one, above something that looks like a nose, starts to count as an eye.

After many rounds of this, the lists of numbers for "a photo of a dog" end up close to the lists for the word "dog". The model was trained on huge numbers of pictures with text, and it learned to put the two in the same neighborhood. When it writes "a brown dog on a sofa", it is reading off that neighborhood.

## Where the difference shows

If a machine saw the way people do, it would fail where people fail. It fails in other places.

- **It trips over simple shapes.** In a 2024 study, four leading models had to say whether two circles overlap or how often two lines cross. They got 58% right on average. People get practically all of these.
- **It can prefer texture to shape.** Researchers gave older image networks a cat whose skin was replaced by elephant skin. People said cat. The networks tended to say elephant.
- **Tiny changes can fool it.** In a well-known example from 2014, a photo of a panda got a faint layer of noise that no person would notice. The network called it a gibbon, and was very sure.

The authors of the circle study found something else worth knowing. The part of the model that takes in the picture did hold enough information to answer. The part that turns it into words failed to use it. The measurement was fine and the understanding was missing.

## So does it see?

It depends on what you mean by the word. If seeing is taking in light patterns and working out what is there, then yes, it does something like that, and often very well. If seeing means there is someone who experiences the red of a tomato, nothing in the process above needs that, and nobody has shown it is there.

For daily use there is a more practical conclusion. Trust it for "what is this" and "summarize this chart". Check it for "how many", "exactly where" and "are these two touching". Anthropic's own guide says the same: counts are approximate, and positions should be verified.

## Sources

- [An Image is Worth 16x16 Words](https://arxiv.org/abs/2010.11929), the paper about cutting pictures into tiles
- [Vision guide of Claude](https://platform.claude.com/docs/en/build-with-claude/vision), for tile size, limits and known weaknesses
- [Vision language models are blind](https://arxiv.org/abs/2407.06581), the test with circles and lines
- [ImageNet-trained CNNs are biased towards texture](https://arxiv.org/abs/1811.12231), the cat with elephant skin
- [Explaining and Harnessing Adversarial Examples](https://arxiv.org/abs/1412.6572), the panda

Next: [what happens inside when an AI "thinks"](/blog/how-does-ai-think).
