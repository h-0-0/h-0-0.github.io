---
layout: post
title: "From Pixels to Privacy-Sensitive Features"
author: "Henry Bourne"
date: 2026-12-23 10:00:00 +0000
categories: blog
tags: [blog]
image: blue-low
image_alt: Blurred streaks of pale and deep blue light
math: true
summary: Our ICLR 2027 paper on how well anyone could reconstruct your data from a trained model, and how to know before you train it.
---

My paper with Robert Allison, *From Pixels to Privacy-Sensitive Features: An Information-Theoretic Framework for Reconstruction Bounds*, has been accepted at ICLR 2027!

<p class="links"><a href="https://arxiv.org/abs/2610.13768">Read it on arXiv</a> or <a href="https://github.com/h-0-0/info_reconstruction_bound">get the code</a></p>

## The question

Models can leak the data they were trained on. The standard defence is DP-SGD, which clips each example's gradient and adds noise during training. It comes with a guarantee, written as a pair of numbers $$(\varepsilon, \delta)$$. But those numbers don't directly tell you what you might actually want to know: if someone attacks this model, how close could they get to reconstructing a training example?

## What we do

We work out a lower bound on the reconstruction error of *every* possible attack. The bound can be computed before you train anything, and it holds even against an attacker who watches the parameters throughout training and knows every other training record.

It combines two things:

* **How much training reveals about a record.** For DP-SGD this depends only on the sampling rates and the amount of noise.
* **How uncertain the record was to begin with.** If your data is easy to guess, an attacker can do well without ever seeing the model. We estimate this uncertainty from a sample of data, with a confidence guarantee.

Rate-distortion theory turns those two into a limit on how accurate a reconstruction can be, on average.

## Why "privacy-sensitive features"?

Being wrong about a few pixels isn't the same as being wrong about whose face it is. Our framework lets you choose the representation in which error is measured, so that the bound is about the thing you want to protect. We do this for raw pixels and for LPIPS, a measure of perceptual similarity. As far as we know, ours is the first lower bound on reconstruction error measured directly by LPIPS.

## What we find

On MNIST, CIFAR-10, CelebA and ImageNette, the bounds still say something useful at the privacy budgets people commonly use, and at weaker ones too ($$\varepsilon > 10$$). We also compare them with strong attacks to see how much room is left between what we can guarantee and what an attacker achieves.

There are limits. The guarantee is about the average record, so it doesn't rule out a particular record being reconstructed more accurately. The bound also isn't tight yet, and the paper looks at where the slack comes from.
