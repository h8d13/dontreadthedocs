---
date: 2026-12-18
title: One bug to the next
description: Theory of Code (2)
tags: [misc]
---

## Abstract

As codebases get larger and more complex, there is an interesting phenomenon
you can observe... The idea is that any bug you find might hint at other similar
bugs.

<img width="1000" height="625" alt="shocked ant" src="{{ '/assets/media/shocked-ant.jpg' | relative_url }}" />

Right? That's crazy.

This makes for a fun hunt, where one finding may lead to the next.

Unlike [fuzzing](https://en.wikipedia.org/wiki/Fuzzing), there is no push-button technique
that will mechanically turn up another candidate. But this is a good use case
for Artificial Intelligence.

## Variant analysis

This hunt does have a name. The [CodeQL docs](https://codeql.github.com/docs/codeql-overview/about-codeql/#about-variant-analysis)
put it this way:

> Variant analysis is the process of using a known security vulnerability as a
> seed to find similar problems in your code.

The classic tooling still expects you to turn that seed into a query, by hand.

The scope here also far exceeds security: any code is subject to variant analysis.

## Setting examples

Say you found an open PR/MR or issue about X or Y, perhaps several related ones.

You could theoretically ask an LLM to find similar problems in other code paths...

Have it rank them too: the obvious ones come out on top, and the bottom is mostly
false positives, over-claims or just intended behaviour. But maybe not all of it?

Wittgenstein's [rule-following paradox](https://en.wikipedia.org/wiki/Rule-following_paradox)
applies here: no example tells you which rule it is an example of. One seed fits many
patterns, which is why several related ones help.

## Patterns

Often, doubters of AI's capabilities will refer to LLMs as "pattern matchers" or "mirrors".
And they are exactly right, in the sense that... That's what LLMs are best at.

### Matching

This pattern matching is not simple [greps](https://en.wikipedia.org/wiki/Grep):
it draws on an understanding of the underlying issue (original example(s)) and
where/how/why/when these code paths run in practice.

The benefit here is that you are not asking it to generate a patch, or take action.
It also implies parsing an amount of code that is tiresome...

You are only identifying **one of your own weaknesses** and realising it could exist
in several places unbeknownst to you. Yet, even when we know the material extensively,
the flaw is our own: we rarely admit that we make mistakes, too.

Humility about our life's work is what effectively increases quality.
Regardless of how we came to introspect. Regardless of what you decide to keep or act on.

An interesting question for you here is: would models be better if they were trained on
more "humiliated" code? The postmortem diffs + repros documented or as I like to call it:

> The itch and the scars

### Duplicating

The same idea applies to duplication: using [LSH](https://en.wikipedia.org/wiki/Locality-sensitive_hashing),
you can find patterns of "waste" that would benefit from abstraction.

One well-written abstraction (when complexity is high enough) reduces the surface
where bugs can live, but it also centralises the mistakes... Duplicated code at least
lets its copies be wrong independently.

Which brings me to my next point.

### Reducing

Once you have several variants, don't just patch them one by one. Fix the root cause
so that the same mistake cannot be made again: a lint rule that rejects it, a type that
can't express it, an API that no longer allows it.

Because we do make the same mistake twice. Being good at something like programming doesn't necessarely mean you are able to spot patterns of issues within your own code.

[Project Zero](https://projectzero.google/2022/06/2022-0-day-in-wild-exploitationso-far.html)
counted 18 zero-days exploited in the wild in the first half of 2022: at least nine were
variants of bugs that had already been patched. But again, this illustrates something larger,
not specific to security.

## Repassage

When doing something or going over material, our brains make _odd_ connections that are
hard to explain to anyone. Much of this is [tacit](https://en.wikipedia.org/wiki/Tacit_knowledge):
we know more than we can tell.

A solution you previously used almost fits a new pattern, so you reuse it and adjust what
doesn't fit: [case-based reasoning](https://en.wikipedia.org/wiki/Case-based_reasoning),
done without even thinking about it.

The trap is that a familiar solution can also stop you from seeing a better one (the
[Einstellung effect](https://en.wikipedia.org/wiki/Einstellung_effect)), which is how the
same mistake can end up in several places.

Often fixing one location helps the next larger ask, step-by-step.

## Conclusion

We are pattern matchers too: that's how the mistake spread, and how one gets found.
Some programmers prefer the latter, rather than creation.

Be curious about the seed, and make it impossible to repeat.

I tend to stay away from the subject of AI, but I thought it was interesting
from the point of view of how we function and malfunction, and how we use it as a tool.

---
