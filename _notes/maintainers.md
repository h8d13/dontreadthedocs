---
date: 2026-12-13
title: Maintainers
description: Time is the only resource.
tags: [arch]
---

## Who maintains the maintainers?

Allan McRae recently
[talked about losing motivation to maintain `pacman`](https://www.reddit.com/r/archlinux/comments/1y18u0i/question_about_pacman_development_and_allan_mcrae/).
His reasons: AI-generated bug reports, GitLab account hassle, an
[unresolved bug in the download code](https://gitlab.archlinux.org/pacman/pacman/-/work_items/297)
introduced by another maintainer, and a well-funded Rust implementation of `pacman`.

The GitLab one I don't really buy: I got my account two days after asking for it.

One thing he said is particularly sad: database signing.
He implemented it over a decade ago, and the official repositories still
don't use it. Packages are signed, the databases
describing them are not. That leaves room for a
[malicious mirror](https://www2.cs.arizona.edu/~jhh/papers/ccs08.pdf) to serve an altered
database.

A security feature just sitting there...

But anything that gets merged in such a popular project is often a "risk" of breaking an
existing flow or needing changes somewhere else. Aside, that pressure relies often on a
single person.

## Puck

I've been working on [`puck`](https://github.com/h8d13/puck), a Rust port of `pacman`.

Partly to understand `libalpm`, partly to see if a viable alternative was possible. But
mostly because I'd seen roughly ten months of inactivity
[upstream](https://gitlab.archlinux.org/pacman/pacman/-/commits/master?ref_type=HEADS)
(`pacman` history).

Ten months without commits is not a problem in itself. I'd rather use something that
works and hasn't been touched in ten years than something that needs fixing every week.
The question is whether it's quiet because it's mature, or because of **the availability
of its maintainers.**

There were several dozen open merge requests with genuine merit (amongst others, some by
Felix Yan, [felixonmars](https://gitlab.archlinux.org/felixonmars)).

Now flip it around. If I'd spent years on `pacman`, how would I feel watching people pour
money into rewriting it while my own issues sit open?

Then again, how long are downstream devs supposed to wait? Being free to go build an
alternative is kind of the whole point of free software. And merging these fixes...
is a logical next step to making `pacman` better.

## Maintaining software

Developing software and maintaining it are two different jobs. Lots of us like the first
one way more than the second.

On my own projects I pick what I work on. Want to dig into some `libalpm` problem? Sure.
Want to play video games all day? Also fine.

A popular project doesn't work like that. Other people's problems decide your day.

And the better you know the codebase, the more you're the one people ping when something
(inevitably) does go wrong.

So you end up reviewing other people's code, reproducing their bugs and explaining
decisions from years ago. Less and less time for the thing that got you there.

Some people like to write code, others are very good at spotting issues in others' code.
The point is that this form of detachment is usually a good sign for a project's leader.

I suspect a lot of "maintainer burnout" is really just this: you signed up to write
software and slowly became a project manager. Different job, different skills, and no
reason to assume you'd enjoy both.

## Dogfooding

From the
[same comment](https://www.reddit.com/r/archlinux/comments/1y18u0i/question_about_pacman_development_and_allan_mcrae/):

> I also have not had an Arch install in a few years! All pacman development has been
> done in a WSL instance, which is surprisingly good.

To me this is a **large issue**. The main developer doesn't run Arch.

Dogfooding to me comes from passion: you use your project every day because you care
about it. Once that's gone, no surprise the motivation goes with it.

Could be the other way around too: losing interest first, then dropping Arch. Either way,
the two go together.

## Funding

I don't know enough about the
[funded Rust implementation](https://www.sovereign.tech/tech/arch-linux-package-management)
Allan referred to (€562,800 over 2024 and 2025) to judge it.

But let's say you have money to improve package management. Fund a new
implementation, or the current one?

A rewrite has a clear deliverable. The existing one... "does `pacman` still work"?

A rewrite also gets a lot for free. In `puck` you can do differential testing against the
C implementation: when unsure how something should behave, I just check what `pacman`
does.

That alone is over twenty years of weird edge cases, already found for me.

The original devs had to find those cases themselves, decide what to do with them and
implement it. How much of a rewrite's "speed" is really just reusing that work?

(Not an argument against rewrites, that would be funny coming from me.) That earlier work
just becomes invisible once it's no longer anyone's individual contribution.

The work is also already done for lots of things in
[`alpm`](https://gitlab.archlinux.org/archlinux/alpm/alpm). But to my knowledge this
doesn't currently cover what a user expects. That's
[planned](https://gitlab.archlinux.org/archlinux/alpm/alpm/-/milestones/5), due end of
2025, and still open.

The two remaining pieces, a
[dependency resolver](https://gitlab.archlinux.org/archlinux/alpm/alpm/-/work_items/194)
and
[local database support](https://gitlab.archlinux.org/archlinux/alpm/alpm/-/work_items/189),
were picked up in late 2025 and have been open since. New funding came in 2026 (Prototype
Fund, June to November), but for [`justpkg`](https://gitlab.archlinux.org/dvzrv/justpkg),
a package build tool, not the user-facing part.

## Moving `makepkg` and friends

I believe `makepkg` is misplaced within the `pacman` codebase (along with other
"modules") that deserve their own appropriate issue/work trackers.

Knowing how to resolve and apply package transactions doesn't mean you should also own
package building. Their releases need to stay in line, but they're different jobs
regardless.

Split up, someone could take over a smaller project they actually understand, without
first learning all of `pacman`. Clear areas, each with someone who owns it.

There is a rust equivalent being built
[here](https://gitlab.archlinux.org/dvzrv/justpkg/-/work_items/2) too, with its own
research repo listing
[flaws in `makepkg`](https://codeberg.org/Nukesor/justpkg-research/src/branch/main/Makepkg-Flaws).
For me, `makepkg` being Bash is a good thing. But hey, who am I to say.

**Building and uploading sit upstream** of the tools users install with; this hierarchy
is as important as any one tool in it. [ALPM](https://gitlab.archlinux.org/archlinux/alpm/alpm)
already lays its crates out this way (but mindmaps make this confusing):

```mermaid
mindmap
  root((ALPM))
    📂 Source
      📄 PKGBUILD
      📄 .SRCINFO
      📚️ alpm-pkgbuild
      ⌨️/📚️ alpm-srcinfo
    📦 Package
      📄 .BUILDINFO
      📄 .INSTALL
      📄 .MTREE
      📄 .PKGINFO
      ⌨️/📚️ alpm-buildinfo
      ⌨️/📚️ alpm-mtree
      📚️ alpm-package
      ⌨️/📚️ alpm-pkginfo
      ⌨️/📚️ alpm-soname
    🗄️ Repository
      📄 desc
      📄 files
      ⌨️/📚️ alpm-repo-db
    🗄️ Package Management
      📄 desc
      📄 files
      ⌨️/📚️ alpm-db
    ✅️ Linting
      ⌨️/📚️ alpm-lint
    💬 Language bindings
      🐍 python-alpm
    🛠️ Utils
      📚️ alpm-common
      📚️ alpm-compress
      📚️ alpm-parsers
```

```mermaid
flowchart LR
  subgraph upstream["Upstream: maintainers"]
    direction TB
    src["📂 Source"] -- build --> pkg["📦 Package"]
    pkg -- upload --> repo["🗄️ Repository"]
  end
  subgraph infra["Infrastructure"]
    direction TB
    mirrors["🌐 Mirrors"]
  end
  subgraph downstream["Downstream: users"]
    direction TB
    pm["🗄️ Package management"] -- install --> sys["💻 System"]
  end
  repo -- mirror --> mirrors
  mirrors -- sync --> pm
```

## Contributions

AI-generated bug reports were another of Allan's points. I already
[wrote a proposal on AI-assisted contributions to `archinstall`](https://github.com/archlinux/archinstall/issues/4710),
mostly about who ends up doing the work: contributor or maintainer.

A report that takes a minute to generate can take an hour to investigate. Whoever
generated it doesn't need to understand the code, or even check the bug is real. Whoever
reviews it does.

Low-effort reports aren't new: "X doesn't work", no logs, no details. AI just makes them
longer and "better" looking for the same effort.

I don't care if a human typed it or a model wrote it. I care if the contributor did the
work to show it's useful. If they didn't, someone else has to. This also means closing
stuff that isn't useful so it doesn't accumulate and clutter a working environment.

Then there's the admin side. Procedures meant to make maintaining easier need maintaining
themselves: accounts, permissions, contribution guidelines, changelogs, moderation. I'd
love to know how much time a big project spends on that instead of the actual software.

On the other hand, a maintainer can just as easily ignore valid comments or concerns from
contributors, and essentially become "judge, jury and executioner" or ignore everything.

Not talking about `pacman` here, just generally.

## Maintenance debt

In my article on minimalism I mostly looked at how much code a feature costs. There's a
human cost too.

As SebastianLarsdatter put it on Reddit, developer time:

> is something that is in very short supply all across the open source eco system.

`archinstall` itself has gone quiet too: no release the whole summer, 100+ commits sitting
on master that were not in users' hands. I practically begged for a release in September.
And since then has been close to nothing, not a
[single commit](https://github.com/archlinux/archinstall/commits/master) since early
October.

Discussion [here](https://github.com/archlinux/archinstall/issues/4779).

When a feature does land, it is not discussed enough or checked so that it will be
"perennial". Meaning it then needs to be reworked...

A feature takes an afternoon. It gets merged, the contributor leaves, and five years later
someone else is debugging it against a new version of some library. Writing it was the
(relatively) cheap part.

So a feature request isn't "just do it": you're asking
someone to keep it alive, document it, test it, etc.

Another reason I like cutting features and dependencies: less stuff for somebody to deal
with later. And if it is to stay, it has to be used and properly integrated.

## Leaving

The more people use something you published, the harder it is to walk away from it.

Nobody uses my project? I can drop it tomorrow. A whole distro depends on it? Now me
leaving is everyone's problem.

Yet all I did was publish code under a license that lets people use and modify it. I
never signed up to maintain it forever.

In theory others can contribute, take over or fork. In practice, learning a mature
codebase well enough takes years or heavy priors in related work.

Paying maintainers would help, but several of Allan's reasons wouldn't go away with a
salary. And telling people not to build alternatives to protect someone's motivation isn't
the answer either.

## Conclusion

A project that can survive the
[departure of its maintainer](https://gitlab.archlinux.org/archlinux/infrastructure/-/work_items/889)
is a more reliable project. Being loyal to your work sometimes means that you do less
of more important stuff (like onboarding good maintainers or reviewing a critical issue).
