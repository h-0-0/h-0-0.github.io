---
layout: post
title: "Noise Contrastive Estimation (2/3) - Ranking NCE"
author: "Henry Bourne"
date: 2026-12-23 08:00:00 +0000
categories: blog
tags: [blog]
image: pink-house
image_alt: A pale house behind pink trees, under a clouded teal sky
summary: What goes wrong with binary NCE for conditional models, and how picking the real sample out of a line-up fixes it.
series: nce
part: 2
short: Ranking NCE
math: true
---

This is the 2nd in a series of 3 posts on Noise Contrastive Estimation (NCE). In the [first post]({{ '/BinaryNCE' | relative_url }}) we fitted a model we couldn't normalise by training a classifier to tell data from noise. It's been a while since I wrote it, and my research has since moved on to privacy, but I'd like to finish what I started!

Last time I left two things open: when the self-normalising trick breaks down, and why a classification objective ends up estimating a density ratio. This post answers both. It mostly follows Ma and Collins' paper ['Noise Contrastive Estimation and Negative Sampling for Conditional Models: Consistency and Statistical Efficiency'](https://arxiv.org/abs/1809.01812). As before, <span style="color:green;">assumptions are in green</span>.

## From one normalising constant to many

In the first post we modelled a single distribution, so there was a single normalising constant to estimate. Often we want a *conditional* model instead, for example the next word $$y$$ given the words before it $$x$$:

$$
p_{m}(y \mid x;\theta) = \frac{\exp(s(x,y;\theta))}{Z(x;\theta)}, \qquad Z(x;\theta) = \sum_{y'} \exp(s(x,y';\theta))
$$

Here $$s$$ is a score function, such as a neural network. The important change is that $$Z(x;\theta)$$ depends on $$x$$. There is now one normalising constant for every possible input.

## Where binary NCE struggles

Binary NCE deals with a normalising constant by making it a parameter, $$c$$. With a conditional model we have two choices, and neither is great:

* Learn a separate constant $$c_{x}$$ for every $$x$$. If $$x$$ is a sequence of words, there are far too many.
* Learn one constant and <span style="color:green;">assume that $$Z(x;\theta^{*})$$ is the same for every $$x$$</span>, so that the model normalises itself.

The second choice is the self-normalisation assumption. It asks for one equation to hold for every possible $$x$$, using only the parameters in $$\theta$$ and one constant. When there are many more values of $$x$$ than parameters, that is a lot to ask. A very flexible model may get close, but we have no guarantee.

## The idea: a line-up

Binary NCE shows the classifier one sample and asks "is this real or noise?". Ranking NCE shows it several samples at once and asks "which one of these is real?".

For each observed pair $$(x, y_{0})$$ we:

* Draw $$K$$ noise samples $$y_{1}, \dots, y_{K}$$ from a noise distribution $$p_{n}(\cdot)$$.
* Score every candidate, correcting for how likely the noise distribution was to produce it: $$\bar{s}(x,y;\theta) = s(x,y;\theta) - \log p_{n}(y)$$.
* Maximise the log-probability of picking out the real one:

$$
J_{R}(\theta) = \mathbb{E}\left[ \log \frac{\exp(\bar{s}(x,y_{0};\theta))}{\sum_{k=0}^{K} \exp(\bar{s}(x,y_{k};\theta))} \right]
$$

This is the cross-entropy loss for a classification problem with $$K+1$$ classes, where the class is the position of the real sample.

Now look at what happens to the normalising constant. Suppose we had used the properly normalised model, which subtracts $$\log Z(x;\theta)$$ from every score. Each term in the fraction is then divided by the same $$Z(x;\theta)$$, because every candidate shares the same $$x$$. It cancels:

$$
\frac{\exp(\bar{s}(x,y_{0}))/Z(x)}{\sum_{k} \exp(\bar{s}(x,y_{k}))/Z(x)} = \frac{\exp(\bar{s}(x,y_{0}))}{\sum_{k} \exp(\bar{s}(x,y_{k}))}
$$

So we never need to compute it, estimate it, or assume that it is constant!

## Why this estimates a density ratio

Let's find the best possible classifier. Put the real sample in a random position in the line-up. Given $$x$$ and all of the candidates, Bayes' rule tells us the probability that the one in position $$i$$ is real:

$$
\begin{aligned}
P(i \mid x, y_{0}, \dots, y_{K}) &= \frac{p_{d}(y_{i} \mid x) \prod_{j \neq i} p_{n}(y_{j})}{\sum_{k} p_{d}(y_{k} \mid x) \prod_{j \neq k} p_{n}(y_{j})} \\
&= \frac{p_{d}(y_{i} \mid x) / p_{n}(y_{i})}{\sum_{k} p_{d}(y_{k} \mid x) / p_{n}(y_{k})}
\end{aligned}
$$

The second line comes from dividing the top and bottom by $$\prod_{j} p_{n}(y_{j})$$. Cross-entropy is optimised when the model's probabilities match the true ones, so at the optimum

$$
\exp(\bar{s}(x,y;\theta^{*})) = c(x)\,\frac{p_{d}(y \mid x)}{p_{n}(y)}
$$

for some function $$c(x)$$ that we can't determine. The classifier has had to learn the density ratio between data and noise, up to a factor that depends only on $$x$$. Multiplying by $$p_{n}(y)$$ and normalising over $$y$$ removes that factor and gives us back $$p_{d}(y \mid x)$$.

The same argument works for binary NCE, where the best classifier has $$G = \log p_{d} - \log p_{n}$$ exactly, with no free factor. This is why binary NCE needs the normalising constant to be right and ranking NCE doesn't.

## Theoretical properties

These are the main results from Ma and Collins, stated informally. Throughout, <span style="color:green;">$$p_{n}(y)$$ is non-zero for every $$y$$, $$x$$ and $$y$$ take finitely many values, and there is a $$\theta^{*}$$ for which the model is correct</span>. They also need some regularity conditions, which are in the paper.

#### Theorem 2.1 - Consistency
For any fixed $$K \geq 1$$, the ranking estimate converges to the true conditional distribution as the amount of data grows. Binary NCE does too, but only if we also assume <span style="color:green;">$$Z(x;\theta^{*})$$ doesn't depend on $$x$$</span>.

#### Discussion of Theorem 2.1:
One noise sample per data point is enough for consistency. This is different from thinking of the noise samples as a rough approximation of $$Z(x;\theta)$$, where you would expect to need $$K \rightarrow \infty$$.

#### Theorem 2.2 - Asymptotic efficiency
As $$K \rightarrow \infty$$, the asymptotic mean squared error of the ranking estimate approaches that of the MLE.

#### Discussion of Theorem 2.2:
More noise samples buy accuracy, and in the limit we lose nothing compared to the MLE. In practice $$K$$ is a trade-off between accuracy and compute.

## A tiny example where binary NCE fails

This one is also from the paper. Let $$x$$ and $$y$$ each take two values, with both values of $$x$$ equally likely. The model has two parameters: the score is $$\log \theta_{1}$$ for the pair $$(x_{1}, y_{1})$$ and $$\log \theta_{2}$$ for the other three pairs. The truth is $$\theta^{*} = (1, 3)$$ and the noise is uniform.

The normalising constants are $$Z(x_{1}) = 1 + 3 = 4$$ and $$Z(x_{2}) = 3 + 3 = 6$$. They differ, so the self-normalising assumption fails. With unlimited data, here is what each method believes about $$p(y_{1} \mid x_{1}) / p(y_{2} \mid x_{1})$$:

| Method | Estimated ratio |
|---|---|
| Truth | 1/3 |
| Ranking NCE | 1/3 |
| Binary NCE | 3/7 |

Binary NCE gets the wrong answer however much data or noise we give it.

## So should we always use ranking NCE?

Not necessarily. If your model is flexible enough to normalise itself, binary NCE is a perfectly good choice: in the paper's language modelling experiments, binary NCE beat ranking NCE in most settings before any regularisation was added. Ranking NCE also only gives you the ratio up to $$c(x)$$, so if you need the actual value of the density you still have to normalise at the end.

And neither version helps with the hardest part, which is finding a good noise distribution. We'll come back to that in the [final post]({{ '/MultinomialNCE' | relative_url }}), where we let go of having just one!
