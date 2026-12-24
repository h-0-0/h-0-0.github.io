---
layout: post
title: "Noise Contrastive Estimation (3/3) - InfoNCE and Multinomial NCE"
author: "Henry Bourne"
date: 2026-12-23 09:00:00 +0000
categories: blog
tags: [blog]
summary: The loss used in contrastive learning, and how to estimate lots of density ratios using a single classifier.
series: nce
part: 3
short: InfoNCE and Multinomial NCE
math: true
---

This is the 3rd and final blog post in a series on Noise Contrastive Estimation (NCE). In the [first]({{ '/BinaryNCE' | relative_url }}) we looked at Binary NCE, where a classifier has to guess whether a sample is 'real' or noise. In the [second]({{ '/RankingNCE' | relative_url }}) we looked at Ranking NCE, where it's given a few samples and has to guess which one is real. In both cases we saw that the classifier ends up learning a density ratio.

In this blog post we'll look at two more versions of NCE. The first is InfoNCE, which is used in 'Contrastive Predictive Coding' and which I promised we'd get to back in the first blog post. The second is Multinomial NCE, which we can use to estimate lots of density ratios at once!

As before, <span style="color:green;">assumptions are in green</span>.

## InfoNCE

InfoNCE was introduced in 2018 by Oord, Li and Vinyals in ['Representation Learning with Contrastive Predictive Coding'](https://arxiv.org/abs/1807.03748). Here the goal is a little different to before. We aren't trying to estimate a model of our data anymore, instead we want to learn useful representations of it. We assume that we have pairs, $$(x, y)$$, that go together. For example, these could be two different crops of the same image.

InfoNCE is essentially Ranking NCE where we use the marginal, $$p(y)$$, as our noise distribution. This is really easy to sample from, we can just take the $$y$$'s from the other pairs in our batch!

But ... you may be asking, don't we need to know $$\log p_{n}(y)$$ so that we can correct our scores? The reason we needed it last time was to recover our model, which we aren't trying to do here. So we'll just leave the correction out and use one positive function, $$f(x,y)$$, as our score:

$$
L_{N} = - \mathbb{E}\left[ \log \frac{f(x,y_{0})}{\sum_{k=0}^{N-1} f(x,y_{k})} \right]
$$

Where $$y_{0}$$ is the $$y$$ that really goes with $$x$$, and the other $$N-1$$ are usually called the 'negatives'.

What does the best $$f$$ look like? We already did the work for this in the last blog post! We just need to swap in our new noise distribution:

$$
f^{*}(x,y) = c(x)\,\frac{p(y \mid x)}{p(y)}
$$

As we don't know $$p(y)$$ we can't use this to get back to $$p(y \mid x)$$. But the ratio is interesting by itself, as it tells us how much more (or less) likely $$y$$ is now that we've seen $$x$$.

### Where does the 'Info' come from?

If we take the $$\log$$ of this ratio and average it we get the mutual information between $$x$$ and $$y$$:

$$
I(x;y) = \mathbb{E}_{p(x,y)}\left[ \log \frac{p(y \mid x)}{p(y)} \right]
$$

And it turns out that the InfoNCE loss gives us a lower bound on it:

$$
I(x;y) \geq \log N - L_{N}
$$

So by minimizing the loss we are maximizing a lower bound on the mutual information! In practice we use two encoders, $$g$$ and $$h$$, and compare their outputs with something like $$f(x,y) = \exp(g(x)^{T} h(y) / \tau)$$, where $$\tau$$ is a temperature. Once we've finished training we keep the encoders, as these give us our representations.

One thing to look out for is that $$L_{N}$$ can't be negative, so our lower bound can never be larger than $$\log N$$. If the true mutual information is larger than this then we won't be able to tell without using more negatives. If you'd like to read more about this check out ['On Variational Bounds of Mutual Information'](https://arxiv.org/abs/1905.06922) by Poole et al.

## Multinomial NCE

So far we've always been comparing two distributions, the data and the noise. But what if we have $$C$$ distributions and we'd like to know the density ratio between every pair of them? We could just train a binary classifier for each pair, but this would mean training $$C(C-1)/2$$ classifiers. It turns out we only need one!

Here we'll be following the paper ['Estimating the Density Ratio between Distributions with High Discrepancy using Multinomial Logistic Regression'](https://arxiv.org/abs/2305.00869) by Srivastava et al. (one of the authors is Michael Gutmann, who co-wrote the paper we followed in the first blog post!). Let's say we have the following setup:

* $$p_{1}(\cdot), \dots, p_{C}(\cdot)$$, the distributions, we assume we have a collection of samples from each of them.
* $$\pi_{1}, \dots, \pi_{C}$$, how often we show our classifier a sample from each distribution.
* $$h_{1}(\cdot;\theta), \dots, h_{C}(\cdot;\theta)$$, the outputs of our classifier, one for each distribution.

We show our classifier a sample, $$u$$, and it has to guess which of the distributions it came from:

$$
P(c \mid u;\theta) = \frac{\pi_{c} \exp(h_{c}(u;\theta))}{\sum_{k=1}^{C} \pi_{k} \exp(h_{k}(u;\theta))}
$$

We then train it using the cross entropy loss, just like any other classifier.

### Why does this work?

Let's use Bayes' rule again! The true probability that $$u$$ came from distribution $$c$$ is:

$$
P^{*}(c \mid u) = \frac{\pi_{c}\, p_{c}(u)}{\sum_{k=1}^{C} \pi_{k}\, p_{k}(u)}
$$

<span style="color:green;">Assuming our model is flexible enough</span>, these two probabilities will be equal at the optimum. Now let's take any two of the distributions, $$i$$ and $$j$$, and divide one probability by the other. The denominators cancel, and so do the $$\pi$$'s, so if we take the $$\log$$ we're left with:

$$
h_{i}(u) - h_{j}(u) = \log \frac{p_{i}(u)}{p_{j}(u)}
$$

So the difference between any two of the outputs is the log density ratio between those two distributions! This means we get all of our density ratios from a single classifier. They're also guaranteed to agree with each other: if we add the log density ratio between $$i$$ and $$j$$ to the one between $$j$$ and $$k$$, we get the one between $$i$$ and $$k$$. This might not be the case if we trained a separate classifier for each pair.

Notice that we could add the same function to every $$h_{c}$$ and nothing would change, so it's only the differences that mean anything (this is similar to the $$c(x)$$ we couldn't determine in Ranking NCE). Also notice that if we set $$C=2$$, and use the data and the noise as our two distributions, we're back to Binary NCE!

### What if I only want one density ratio?

Multinomial NCE can still help! Let's say we want the density ratio between $$p(\cdot)$$ and $$q(\cdot)$$. If they are very different then it's really easy to tell their samples apart, so our classifier can do very well without having learnt much about the density ratio. This is known as the density chasm problem, and is one of the reasons why finding a good noise distribution is so hard.

What we can do is add some extra distributions that overlap with both $$p(\cdot)$$ and $$q(\cdot)$$, and train our classifier on all of them. This gives it a harder problem to solve, and it also gets to see samples from in between $$p(\cdot)$$ and $$q(\cdot)$$. Once it's trained we just use $$h_{p} - h_{q}$$ and ignore the other outputs. Of course, we now have to choose the extra distributions, and the authors point out that this choice matters a lot!

## Comparing them all

Here is everything we've looked at in one place:

| | What the classifier sees | What it has to guess | What we learn |
|---|---|---|---|
| Binary NCE | One sample | Is it real or noise? | $$\log p_{d}/p_{n}$$ |
| Ranking NCE | $$x$$ and $$K+1$$ samples | Which one is real? | $$\log p_{d}(y \mid x)/p_{n}(y)$$, up to $$c(x)$$ |
| InfoNCE | $$x$$ and $$N$$ samples | Which one goes with $$x$$? | $$\log p(y \mid x)/p(y)$$, up to $$c(x)$$ |
| Multinomial NCE | One sample | Which of the $$C$$ distributions is it from? | $$\log p_{i}/p_{j}$$ for every pair |

Ranking NCE and Multinomial NCE can be easy to mix up as they both use a softmax. In Ranking NCE the classes are the samples we're choosing between, and we use the same score function for all of them. In Multinomial NCE the classes are the distributions, and each one has its own output.

## A final 🌯-up

Wrapping up, we started out wanting to fit a model that we couldn't normalize, and ended up being able to estimate lots of density ratios with a single classifier! So which one should you use? It depends on what you're trying to do:

* Binary NCE, if your model has one normalizing constant or is flexible enough to self-normalise.
* Ranking NCE, if your model is conditional and you can't rely on it to self-normalise.
* InfoNCE, if it's the representations you're after.
* Multinomial NCE, if you want the density ratios between lots of distributions, or between two that are very different.

That's the end of the series! If you have any feedback on these blogs please email me and I'll aim to address it. Thanks for reading!
