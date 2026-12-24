---
layout: post
title: "Noise Contrastive Estimation (2/3) - Ranking NCE"
author: "Henry Bourne"
date: 2026-12-23 08:00:00 +0000
categories: blog
tags: [blog]
summary: Why Binary NCE struggles with conditional models, and how ranking samples against each other helps.
series: nce
part: 2
short: Ranking NCE
math: true
---

This is the 2nd in a series of 3 blog posts on Noise Contrastive Estimation (NCE). If you haven't read the [first one]({{ '/BinaryNCE' | relative_url }}) I'd recommend starting there, as we'll be reusing a lot of the notation and ideas! It's been a while since I wrote it and my research has since moved on to privacy, but I'd like to finish what I started.

In the last blog post we saw how Binary NCE can be used to estimate a parameterized statistical model when we can't use the MLE. I finished by saying that it isn't always so great, because of the self-normalising assumption. I also promised to show mathematically why this kind of objective function leads to us estimating a density ratio. In this blog post we'll do both, and look at how Ranking NCE lets us get rid of the self-normalising assumption. We'll mostly be following the paper ['Noise Contrastive Estimation and Negative Sampling for Conditional Models: Consistency and Statistical Efficiency'](https://arxiv.org/abs/1809.01812) by Ma and Collins.

Again, I'm going to put <span style="color:green;">assumptions in green</span> so that they are easily identifiable!

## What if our model is conditional?

Last time we were estimating a single distribution, so there was only one normalizing constant to worry about. But often what we want is a *conditional* model. For example, in language modelling we want the probability of the next word, $$y$$, given the words that came before it, $$x$$. Let's consider what our model looks like now:

$$
p_{m}(y \mid x;\theta) = \frac{\exp(s(x,y;\theta))}{Z(x;\theta)}, \qquad Z(x;\theta) = \sum_{y'} \exp(s(x,y';\theta))
$$

Where $$s(x,y;\theta)$$ is a score function that tells us how well $$y$$ goes with $$x$$ (this could be a neural network, for example). Notice that the normalizing constant, $$Z(x;\theta)$$, now depends on $$x$$! So we no longer have just one normalizing constant, we have one for every possible value of $$x$$.

## Why not Binary NCE?

In Binary NCE we dealt with the normalizing constant by adding it as a parameter, $$c$$, and estimating it along with all our other parameters. If we try to do the same thing here we have two options:

* Add a parameter $$c_{x}$$ for every value of $$x$$. If $$x$$ is a sequence of words then this is a lot of parameters!
* Add just one parameter, $$c$$, and <span style="color:green;">assume that $$Z(x;\theta^{*})$$ is the same for every $$x$$</span>.

The second option is the self-normalising assumption. It's a pretty strong assumption, as we need it to hold for every possible $$x$$ and we only have our model parameters and $$c$$ to make that happen. This is what I was getting at in the last blog post when I said we can't use Binary NCE if there are many more possible values than free parameters. If our model is very flexible it might get close, but we don't have any guarantee that it will 😞.

## Let's rank instead!

In Binary NCE we show our classifier one sample and it has to guess whether it's 'real' or noise. In Ranking NCE we instead show it a few samples at once, only one of which is real, and it has to guess which one. For each observed pair $$(x, y_{0})$$ we:

* Sample $$K$$ noise samples, $$y_{1}, \dots, y_{K}$$, from a noise distribution $$p_{n}(\cdot)$$.
* Give each of the $$K+1$$ samples a score, correcting for how likely it is under the noise distribution: $$\bar{s}(x,y;\theta) = s(x,y;\theta) - \log p_{n}(y)$$.
* Maximize the log probability of choosing the real one.

This gives us the following objective function:

$$
J_{R}(\theta) = \mathbb{E}\left[ \log \frac{\exp(\bar{s}(x,y_{0};\theta))}{\sum_{k=0}^{K} \exp(\bar{s}(x,y_{k};\theta))} \right]
$$

If you've trained a classifier before this should look familiar! Up to a minus sign it's the cross entropy loss for a classification problem with $$K+1$$ classes, where the class is which of the $$K+1$$ samples is the real one.

So how does this help us with the normalizing constant? Let's see what happens if we use the normalized model instead, which means dividing by $$Z(x;\theta)$$ everywhere:

$$
\frac{\exp(\bar{s}(x,y_{0};\theta))/Z(x;\theta)}{\sum_{k} \exp(\bar{s}(x,y_{k};\theta))/Z(x;\theta)} = \frac{\exp(\bar{s}(x,y_{0};\theta))}{\sum_{k} \exp(\bar{s}(x,y_{k};\theta))}
$$

All of the samples are scored with the same $$x$$, so they all have the same normalizing constant and it cancels! This means we don't need to compute it, we don't need to estimate it and we don't need to assume it's the same for every $$x$$.

## Why does this estimate a density ratio?

I said in the last blog post that I'd show this mathematically, so let's do it! What we'll do is work out what the best possible classifier looks like.

Let's say the real sample is equally likely to be in any of the $$K+1$$ positions. Then, using Bayes' rule, the probability that the sample in position $$i$$ is the real one is:

$$
\begin{aligned}
P(i \mid x, y_{0}, \dots, y_{K}) &= \frac{p_{d}(y_{i} \mid x) \prod_{j \neq i} p_{n}(y_{j})}{\sum_{k} p_{d}(y_{k} \mid x) \prod_{j \neq k} p_{n}(y_{j})} \\
&= \frac{p_{d}(y_{i} \mid x) / p_{n}(y_{i})}{\sum_{k} p_{d}(y_{k} \mid x) / p_{n}(y_{k})}
\end{aligned}
$$

Where to get the second line we just divide the top and bottom by $$\prod_{j} p_{n}(y_{j})$$. The cross entropy is optimized when the probabilities from our classifier match the true ones, so <span style="color:green;">assuming our model is able to match them</span>, at the optimum we have:

$$
\exp(\bar{s}(x,y;\theta^{*})) = c(x)\,\frac{p_{d}(y \mid x)}{p_{n}(y)}
$$

Where $$c(x)$$ is some function that we can't determine. So our classifier has to learn the density ratio between the data and the noise, up to a factor that only depends on $$x$$! If we then multiply by $$p_{n}(y)$$ and normalize over $$y$$ this factor disappears and we get back $$p_{d}(y \mid x)$$.

We can use the same argument for Binary NCE. In that case the best classifier has $$G(u) = \log p_{d}(u) - \log p_{n}(u)$$ exactly, there's no $$c(x)$$ to play with. This is why Binary NCE needs the normalizing constant to be right and Ranking NCE doesn't.

## Theoretical Properties

We now introduce some theoretical properties of Ranking NCE. Like last time they are similar to those we find for MLE. I'm going to state them informally, the full versions and the proofs can be found in the paper by [Ma and Collins](https://arxiv.org/abs/1809.01812) (along with a few regularity conditions that I'm leaving out here).

#### Assumption 2.1 <a id="A2.1"></a>
<span style="color:green;">$$p_{n}(y)$$ is non-zero for every $$y$$, and $$x$$ and $$y$$ can only take a finite number of values.</span>

#### Assumption 2.2 <a id="A2.2"></a>
<span style="color:green;">There is a $$\theta^{*}$$ such that $$p_{d}(y \mid x) = p_{m}(y \mid x;\theta^{*})$$.</span>

#### Assumption 2.3 <a id="A2.3"></a>
<span style="color:green;">$$Z(x;\theta^{*})$$ is the same for every $$x$$.</span>

#### Theorem 2.1 - Consistency <a id="T2.1"></a>
If [Assumption 2.1](#A2.1) and [Assumption 2.2](#A2.2) hold then, for any $$K \geq 1$$, the Ranking NCE estimate converges to the true conditional distribution as our sample size increases. For this to be true of Binary NCE we need [Assumption 2.3](#A2.3) as well.

#### Discussion of Theorem 2.1:
This theorem tells us that we only need one noise sample for each observed sample to get a consistent estimate! This might be surprising if you were thinking of the noise samples as a way to approximate $$Z(x;\theta)$$, as then you'd expect to need $$K \rightarrow \infty$$. [Assumption 2.1](#A2.1) is pretty easily fulfilled, for example by a uniform distribution over all the words in our vocabulary. [Assumption 2.3](#A2.3) is the self-normalising assumption from before, and we've seen that it isn't so easy to fulfill.

#### Theorem 2.2 - Asymptotic efficiency <a id="T2.2"></a>
As $$K \rightarrow \infty$$, the asymptotic mean squared error of the Ranking NCE estimate approaches that of the MLE.

#### Discussion of Theorem 2.2:
This theorem says that the more noise samples we use the closer we get to the MLE, which you may remember achieves the Cramer-Rao lower bound. In practice we have to choose $$K$$ by trading off how accurate we want our estimate to be against how much compute we have.

## An example where Binary NCE goes wrong

Let's look at a small example, which is also from the paper. Let $$x$$ and $$y$$ each take one of two values, with both values of $$x$$ equally likely. Our model has two parameters: the score is $$\log \theta_{1}$$ for the pair $$(x_{1}, y_{1})$$ and $$\log \theta_{2}$$ for the other three pairs. The true parameters are $$\theta^{*} = (1, 3)$$ and we use uniform noise.

Our normalizing constants are then $$Z(x_{1}) = 1 + 3 = 4$$ and $$Z(x_{2}) = 3 + 3 = 6$$. These are different, so [Assumption 2.3](#A2.3) doesn't hold! Here is what each method would tell us $$p(y_{1} \mid x_{1}) / p(y_{2} \mid x_{1})$$ is if we had unlimited data:

| Method | Estimated ratio |
|---|---|
| Truth | 1/3 |
| Ranking NCE | 1/3 |
| Binary NCE | 3/7 |

So Binary NCE gets the wrong answer, and giving it more data or more noise samples won't fix it.

## A quick 🌯-up

Wrapping up, we can use Ranking NCE to estimate a conditional model without computing any normalizing constants and without the self-normalising assumption. It also has similar statistical properties to the MLE! So this is why Ranking NCE is great!

Why is it not so great? It only gives us the density ratio up to $$c(x)$$, so if we need the actual value of the density we still have to normalize at the end. It also isn't always better than Binary NCE. If your model is flexible enough to self-normalise then Binary NCE is a perfectly good choice, and in the language modelling experiments in the paper it actually beat Ranking NCE in most settings before any regularisation was added.

And finding a good noise distribution is still hard! In the [final blog post]({{ '/MultinomialNCE' | relative_url }}) we'll look at InfoNCE, which gets its noise from the data itself, and at Multinomial NCE, which lets us use lots of distributions instead of just one.
