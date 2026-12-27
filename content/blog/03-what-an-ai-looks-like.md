---
title: What does an AI look like in real life?
topic: ai
date: 2026-12-27
excerpt: Behind the chat window there is a file, a row of loud metal boxes and a lot of cooling water. A look at the machine you are talking to, with real sizes and weights.
coverAlt: A row of tall black server racks with blue lights in a dark hall
metaTitle: What does AI look like in real life? The machine
metaDescription: What does AI look like in real life? A model is a file of numbers on servers that weigh 130 kg and draw 10 kW. Real sizes, with sources.
keywords: what does AI look like, AI data center, GPU server, AI model size, Llama 3.1 405B
---

Films show a glowing brain or a red eye. So what does AI look like when you take the chat window away? Is there a machine somewhere? Yes, and you could stub your toe on it.

There are two things to look at: the model, which is a file, and the computers that run it.

## The model is a file

Everything a language model has learned sits in a list of numbers called weights. The list is saved in files, like a video or a zip archive. Nothing in there is readable. Open it and you get number after number.

For models that anyone may download, the size is public:

| Model | Numbers in it | Size of the files |
| --- | --- | --- |
| GPT-2, the small version from 2019 | about 124 million | 548 MB |
| Llama 3.1 405B, from 2024 | 405,853,388,800 | about 812 GB |

The old one fits on any phone. The big one needs most of a 1 TB disk, and it is still only a file. Copy it and you have two. Companies like OpenAI, Google and Anthropic do not publish the size of their largest models, so any number you read about those is a guess.

## The computer it needs

Storing the file is easy. Using it is the hard part, because for every small piece of an answer the computer has to calculate with practically all of those numbers. They have to be in very fast memory, right beside the chips that do the math. Those chips are GPUs, which were first made for games.

An NVIDIA H100, a common one, has 80 GB of memory. The 812 GB of Llama 3.1 do not fit in one, or in eight. Meta's solution was to store each number with half the precision, which brings the model down to about 406 GB. Then it runs in one server with eight GPUs.

![A server with eight GPUs drawn next to an adult for size: 36 centimeters high, 130 kilograms, 10.2 kilowatts](/blog/server-next-to-person.webp "One DGX H100, drawn to scale next to a person of 1.70 m. It holds one very large model.")

That server is a real product, the DGX H100, and its manual lists the numbers. It is 356 mm high and 482 mm wide, weighs up to 130 kg and draws up to 10.2 kilowatts. That is like five kettles boiling at once, all day. Nearly all of it turns into heat, so the fans are very loud.

## The newer version is a cabinet

Newer systems no longer stop at one box. The GB300 NVL72 from NVIDIA is a cabinet about 2.2 meters high in which 72 GPUs work together like one giant chip. According to Lenovo, which builds one, a single cabinet draws about 135 kilowatts, and around 90% of the heat is carried away by liquid in pipes. Air alone would not be enough.

A data center has rows and rows of these, with power lines, pumps and cooling plants around them. For the training of Llama 3.1 405B, Meta used more than 16,000 H100 GPUs at the same time.

## What happens when you press Enter

1. Your message travels over the internet to a data center, maybe on another continent.
2. A free group of GPUs that already has the model in its memory takes it, along with messages of other people. They are calculated together to save time.
3. The answer is made [one piece at a time](/blog/how-does-ai-think), and each piece is sent back as soon as it is ready. That is why the text appears bit by bit. It is no typing effect.
4. When it is done, the GPUs move on to somebody else.

So there is no single AI sitting somewhere and waiting for you. The same file is loaded in many machines, and your next message may be answered by a different one.

![The way of a message from a phone to a data center with several servers and back](/blog/message-journey.webp "Every server holds the same copy, so any of them can answer.")

## Can it run at home?

Smaller models can. Many run on a normal laptop, without internet, and they are good enough for summaries or for help with code. What you give up is knowledge and accuracy. The biggest models stay in the cabinets with the water pipes for now.

## Sources

- [GPT-2 files](https://huggingface.co/openai-community/gpt2/tree/main) and [Llama 3.1 405B](https://huggingface.co/meta-llama/Llama-3.1-405B) on Hugging Face, for the sizes
- [Introducing Llama 3.1](https://ai.meta.com/blog/meta-llama-3-1/), Meta, for the 16,000 GPUs and the smaller number format
- [DGX H100 user guide](https://docs.nvidia.com/dgx/dgxh100-user-guide/introduction-to-dgxh100.html), NVIDIA, for size, weight and power
- [GB300 NVL72 by Lenovo](https://lenovopress.lenovo.com/lp2357-lenovo-nvidia-gb300-nvl72-rack-scale-ai), for the power and cooling of a cabinet
