---
layout: post
title: "Noise Contrastive Estimation (3/3) - InfoNCE and Multinomial NCE"
author: "Henry Bourne"
date: 2026-12-23 09:00:00 +0000
categories: blog
tags: [blog]
image: pink-river
image_alt: Dark teal water meeting a grey, muddy riverbank
summary: From the loss behind contrastive learning to a classifier that estimates many density ratios at once.
series: nce
part: 3
short: InfoNCE and Multinomial NCE
math: true
---

This is the last in a series of 3 posts on Noise Contrastive Estimation (NCE). In the [first]({{ '/BinaryNCE' | relative_url }}) we classified samples as data or noise. In the [second]({{ '/RankingNCE' | relative_url }}) we picked the real sample out of a line-up. Both times, a classifier ended up learning a density ratio.

This post takes that idea in two directions. InfoNCE cares about the ratio itself, rather than using it to recover a model, and multinomial NCE estimates lots of ratios with one classifier.

## InfoNCE

InfoNCE was introduced in ['Representation Learning with Contrastive Predictive Coding'](https://arxiv.org/abs/1807.03748) by Oord, Li and Vinyals. The setting is slightly different to before. We have pairs $$(x, y)$$ that belong together, such as two views of the same image, and we want to learn useful representations of them.

Take ranking NCE and use <span style="color:green;">the marginal $$p(y)$$ as the noise distribution</span>. Sampling from it is easy: just take the $$y$$ from other pairs in your batch. We don't know $$p(y)$$, so we can't correct the score by $$\log p_{n}(y)$$ like we did last time. Instead we let one positive function $$f$$ absorb everything:

$$
L_{N} = - \mathbb{E}\left[ \log \frac{f(x,y_{0})}{\sum_{k=0}^{N-1} f(x,y_{k})} \right]
$$

Here $$y_{0}$$ is the true partner of $$x$$ and the other $$N-1$$ are the 'negatives'. We already worked out the optimum in the last post. Swapping in our new noise distribution gives:

$$
f^{*}(x,y) = c(x)\,\frac{p(y \mid x)}{p(y)}
$$

By giving up on knowing $$p(y)$$ we have given up on recovering $$p(y \mid x)$$. But this ratio is interesting in its own right, since it tells us how much more likely $$y$$ becomes once we have seen $$x$$.

### The link to mutual information

The average log of that ratio is the mutual information between $$x$$ and $$y$$:

$$
I(x;y) = \mathbb{E}_{p(x,y)}\left[ \log \frac{p(y \mid x)}{p(y)} \right]
$$

and the InfoNCE loss gives us a lower bound on it:

$$
I(x;y) \geq \log N - L_{N}
$$

So making the loss smaller pushes up a lower bound on the mutual information. In practice $$f$$ compares the outputs of two encoders, for example $$f(x,y) = \exp(g(x)^{T} h(y) / \tau)$$, with a temperature $$\tau$$. The encoders $$g$$ and $$h$$ are what we keep.

There's a catch. The loss is never negative, so the bound can never be bigger than $$\log N$$. If the true mutual information is larger than that, you need more negatives to see it. ['On Variational Bounds of Mutual Information'](https://arxiv.org/abs/1905.06922) by Poole et al. is a good place to read more.

## Multinomial NCE: many ratios at once

So far there have always been two distributions, data and noise. What if we have $$C$$ of them, $$p_{1}, \dots, p_{C}$$, and want to compare them all? We could train a binary classifier for every pair, but that is $$C(C-1)/2$$ classifiers. It turns out that one is enough.

I'm following ['Estimating the Density Ratio between Distributions with High Discrepancy using Multinomial Logistic Regression'](https://arxiv.org/abs/2305.00869) by Srivastava et al. One of the authors is Michael Gutmann, who also co-wrote the original NCE paper.

Draw a sample $$u$$ from a random one of the distributions, choosing distribution $$c$$ with probability $$\pi_{c}$$, and ask the classifier which one it came from. We give the classifier one output $$h_{c}$$ per distribution:

$$
P(c \mid u;\theta) = \frac{\pi_{c} \exp(h_{c}(u;\theta))}{\sum_{k=1}^{C} \pi_{k} \exp(h_{k}(u;\theta))}
$$

and train it with cross-entropy as usual.

### Why it works

Bayes' rule gives the true probability that $$u$$ came from distribution $$c$$:

$$
P^{*}(c \mid u) = \frac{\pi_{c}\, p_{c}(u)}{\sum_{k=1}^{C} \pi_{k}\, p_{k}(u)}
$$

<span style="color:green;">If the model is flexible enough to match it</span>, the two are equal at the optimum. Now take any two distributions $$i$$ and $$j$$ and divide one probability by the other. The denominators cancel, and so do the $$\pi$$s:

$$
h_{i}(u) - h_{j}(u) = \log \frac{p_{i}(u)}{p_{j}(u)}
$$

That's it! The difference between any two outputs is the log density ratio between those two distributions. We train one classifier and get every pair for free, and the ratios always agree with each other: going from $$i$$ to $$j$$ and then $$j$$ to $$k$$ gives the same answer as going straight from $$i$$ to $$k$$. With separately trained binary classifiers that wouldn't be guaranteed.

As before there is something we can't recover. Adding the same function to every $$h_{c}$$ changes nothing, so only the differences mean anything.

If we set $$C = 2$$, with one distribution being the data and the other the noise, this is binary NCE.

### Why you'd want this even for one ratio

At the end of the last post I said that finding a good noise distribution is the hardest part. If $$p$$ and $$q$$ are very different, a classifier can separate them almost perfectly without learning much about their ratio. Lots of quite different functions all classify well, and most of them are poor estimates of $$\log p/q$$. This is known as the density chasm problem.

The multinomial version gives us a way across. Add extra distributions that overlap with both $$p$$ and $$q$$, and train one classifier on all of them. The problem is harder now, so the classifier has to be more careful, and there is training data in the gap between $$p$$ and $$q$$. At the end we read off $$h_{p} - h_{q}$$ and ignore the rest. You do have to pick the extra distributions, and the authors point out that this choice matters a lot.

## How they fit together

| | The classifier sees | It has to say | What we learn |
|---|---|---|---|
| Binary NCE | One sample | Data or noise? | $$\log p_{d}/p_{n}$$ |
| Ranking NCE | $$K+1$$ samples and $$x$$ | Which one is real? | $$\log p_{d}(y \mid x)/p_{n}(y)$$, up to $$c(x)$$ |
| InfoNCE | $$N$$ samples and $$x$$ | Which one belongs with $$x$$? | $$\log p(y \mid x)/p(y)$$, up to $$c(x)$$ |
| Multinomial NCE | One sample | Which of $$C$$ distributions? | $$\log p_{i}/p_{j}$$ for every pair |

It's easy to mix up the ranking and multinomial versions, as both use a softmax. In ranking NCE the classes are positions in a line-up, and one score function is applied to every candidate. In multinomial NCE the classes are distributions, and each has its own output.

## A final 🌯-up

If you take one thing from these posts, it should be this: train a classifier to tell where samples came from, and at its optimum it knows the ratio of their densities. Everything else is a choice about which samples to show it and which question to ask.

Thanks for reading!
