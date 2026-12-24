---
layout: post
title: "From Pixels to Privacy-Sensitive Features"
author: "Henry Bourne"
date: 2026-12-23 10:00:00 +0000
categories: blog
tags: [blog]
math: true
summary: Our ICLR 2027 paper on how well anyone could reconstruct your data from a trained model, and how to know before you train it.
---

My paper with Robert Allison, *From Pixels to Privacy-Sensitive Features: An Information-Theoretic Framework for Reconstruction Bounds*, has been accepted at ICLR 2027! In this blog post I'll give a quick overview of what we did and why, if you'd like the details then check out the paper.

<p class="links"><a href="https://arxiv.org/abs/2610.13768">Read it on arXiv</a> or <a href="https://github.com/h-0-0/info_reconstruction_bound">get the code</a></p>

## What's the problem?

Machine learning models can leak the data they were trained on. The standard way to defend against this is DP-SGD, which clips each example's gradient and adds noise during training. This gives us a privacy guarantee in the form of two numbers, $$(\varepsilon, \delta)$$. But ... what do these numbers actually mean for the people in our dataset? What we'd really like to know is, if someone attacks our model, how close could they get to reconstructing one of our training examples?

## What we do

We derive a lower bound on the reconstruction error that holds for *every* possible attack. You can compute it before you've trained anything! It holds even if the attacker gets to see the parameters throughout training and knows every other record in the training set.

The bound combines two things:

* **How much training reveals about a record.** For DP-SGD this only depends on the sampling rates and how much noise we add.
* **How uncertain the record was to begin with.** If your data is easy to guess then an attacker can do well without even looking at the model! We estimate this from a sample of data, with a confidence guarantee.

We then use rate-distortion theory to turn these into a limit on how accurate a reconstruction can be on average.

## Why "privacy-sensitive features"?

If someone reconstructs a photo of you, you probably don't mind if they get a few of the pixels wrong, you mind if it still looks like you! So our framework lets you choose the representation that error is measured in, which means the bound can be about the thing you actually want to protect. We do this for raw pixels and for LPIPS, a measure of perceptual similarity. As far as we know, ours is the first lower bound on reconstruction error measured directly by LPIPS.

## Does it work?

We tried it on MNIST, CIFAR-10, CelebA and ImageNette, and found that the bounds still tell us something useful at the privacy budgets people commonly use, and even at weaker ones ($$\varepsilon > 10$$). We also compare them to strong attacks, to see how big the gap is between what we can guarantee and what an attacker can actually do.

What are the limitations? Our guarantee is about the average record, so it doesn't rule out one particular record being reconstructed more accurately. The bound also isn't tight yet, in the paper we look at where the gap comes from.

If you have any questions about the paper please email me!
