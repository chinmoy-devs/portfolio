---
title: Why AI makes things up, and says it so confidently
topic: ai
date: 2026-12-27
excerpt: Chatbots invent court cases, birthdays and functions that do not exist. It is less mysterious than it sounds. They were graded like students who lose nothing by guessing.
coverAlt: A speech bubble that says "Yes, I am 100% sure", next to a heap of loose letter blocks
metaTitle: Why does AI make things up? Hallucinations explained
metaDescription: Why does AI make things up? Tests reward a lucky guess over "I don't know". What two studies found, and how to catch a made-up answer.
keywords: why does AI make things up, AI hallucination, ChatGPT wrong answers, AI fact checking
---

In 2023 two lawyers in New York handed a court a document that cited earlier cases. The judge could not find them. They did not exist. ChatGPT had made them up, with names, numbers and quotes. The lawyers and their firm were fined 5,000 dollars.

So why does AI make things up, and why does it sound so sure while doing it?

## It is built to continue text

A language model learns by predicting what comes next in huge amounts of text. That works very well for anything with a pattern. Spelling follows patterns, so models hardly ever misspell a word. Brackets come in pairs, so they get closed.

A stranger's birthday has no pattern. If it appeared once in the training text, or never, there is nothing to work it out from. But the model knows exactly what an answer to that question looks like: a day, a month and a year. So it can produce a perfect-looking date without having the fact.

OpenAI's researchers showed this with one of their own names. They asked a popular chatbot for the title of Adam Tauman Kalai's PhD thesis. He is an author of the study. It gave three different titles, all wrong. His birthday: three dates, all wrong.

## Guessing pays off in tests

The same study, from September 2025, asks why this survives all the later training. The answer is the way models are graded.

Think of an exam with one point for a right answer and nothing for a wrong or an empty one. If you leave blanks, you lose. If you guess, you sometimes win. Most tests for AI models work like this, and models are tuned to do well in them.

OpenAI compared two of its models on a set of short factual questions:

| | gpt-5-thinking-mini | o4-mini |
| --- | --- | --- |
| Did not answer | 52% | 1% |
| Right | 22% | 24% |
| Wrong | 26% | 75% |

On a ranking that counts only right answers, the older o4-mini wins with 24 to 22. It is also wrong three times out of four, because it almost never says that it does not know.

![Two bars for the two models. Both have a similar part of right answers, but one has 75 percent wrong answers and the other 26 percent](/blog/guess-or-pass.webp "Nearly the same number of right answers, and almost three times as many wrong ones.")

## A look at the switch

Anthropic found something that fits this inside its own model. When asked a question, Claude's default is to say that it does not have enough information. A second signal, something like "I know this name", turns that default off.

For Michael Jordan the signal is right, and it answers. For the invented name Michael Batkin it stays quiet, and the model declines. When the researchers switched the "known name" signal on by force, the model claimed again and again that Michael Batkin plays chess.

That can also go wrong on its own. A name may sound familiar while nothing else about the person is known. The brake is released, and the model has to say something.

## How to catch it

Some kinds of questions are riskier than others. Be careful with exact dates, prices, quotes, page numbers, links, laws, medicine doses, and small functions of a programming library.

What helps:

- **Give it the source.** Paste the document or the manual and ask for an answer from that text only.
- **Allow "I don't know".** Write it into the question. It sounds silly and it does change the answers.
- **Open the links.** A link that looks right may lead nowhere. The New York lawyers would have needed five minutes.
- **Ask again in a new chat.** Invented details tend to change from one time to the next, like the three birthdays.
- **For code, run it.** A function that does not exist fails at once, which makes code one of the safer places to use AI.

Do not go by the tone. The model writes a wrong date in the same calm sentence as a right one, because to the model both are only likely text.

## Will it go away?

It is getting less. The authors say that a model can always refuse to answer when it is unsure, so making things up is not unavoidable. But they also say that the popular rankings have to stop rewarding lucky guesses first.

Until then, treat a chatbot like a very well-read friend who hates to admit that they do not know.

## Sources

- [Why language models hallucinate](https://openai.com/index/why-language-models-hallucinate/), OpenAI, and [the full paper](https://arxiv.org/abs/2509.04664)
- [Tracing the thoughts of a large language model](https://www.anthropic.com/research/tracing-thoughts-language-model), Anthropic
- [Mata v. Avianca](https://en.wikipedia.org/wiki/Mata_v._Avianca,_Inc.), the case of the invented citations

Related: [does an AI really see a picture?](/blog/does-ai-see-images)
