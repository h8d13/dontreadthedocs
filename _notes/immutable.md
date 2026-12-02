---
date: 2026-12-02
title: Immutable
description: The future of Linux distros.
tags: [arch]
---

## Abstract

"Immutable" can mean three things:

- **Immutable:** the OS (usually `/usr`) is a read-only image. An update is a whole
  new image, picked at next boot. The old one stays as fallback.
- **Immutable with restrictions:** same base, but anything you add goes through what
  the distro allows: Flatpak, containers, layering, `sysext`...
- **Immutable-ish with safety mechanisms:** still an image, but writable like a normal
  box. Every update is a new version, old ones stay bootable.

## Existing tooling

Arch Linux has long relied heavily on [systemd](https://github.com/systemd/systemd)
for the latest features (such as HSM `cryptenroll` with FIDO2 keys) and more...

On a standard install today, an update wipes your kernel modules from under your feet.
This is a "partial update" where a reboot is **required**
(alongside another kind, where you sync databases without fully updating).

Essentially, an ideal system would fix these cases "naturally".

Some projects aim to fix this directly:

- <https://archlinux.org/packages/extra/any/kernel-modules-hook/>
- Many 'distros' that have immutable roots, where updates happen in an overlay.

This led me to explore how `systemd` keeps adding options to do this without needing
external glue.

The original [blog post](https://0pointer.net/blog/fitting-everything-together.html)
describes in detail how future systems could be more streamlined.

This essentially became the blueprint:

- <https://github.com/systemd/mkosi>
- <https://github.com/systemd/particleos>

There is already plenty of prior art:

- <https://invent.kde.org/kde-linux/kde-linux>
- <https://store.steampowered.com/steamos>

(And Fedora's Atomic builds, among other projects (GNOME OS, NixOS, Aeon/MicroOS).)

There are also many projects that do this at a lower level: `composefs` `ostree` `bootc`

But if you are like me, you are probably wondering: **what does all that even mean?**

## Preferences assumption

First, the main thing is that this mostly forces you **into specific paths**.

Integrating with bootloaders means picking one (often `grub` or `sd-boot`).
Similarly, the filesystem type is often already picked (`btrfs` in many cases).

That's because owning these means more code to maintain, handling the quirks of each
piece in the puzzle. So I tried building my own: <https://github.com/h8d13/nixarch>
(This first iteration relied heavily on `grub` and `nixstore`.)

To me, the best way to handle this is a minimal "config" that can then be split
into branches with code specific to other configurations, keeping the "base"
minimal enough that supporting another tool is just a matter of adapting code.

This is the opposite of stacking code to handle every configuration, which becomes
more error-prone and harder to read and maintain.

## Host assumption

The other issue I see with this is that `mkosi` is expected on a "stable" box,
to create iterations... But where does that leave the user-facing "glue"?

So I attempted my own in [caeoma](https://github.com/h8d13/caeoma) which is fully
integrated into [`archinstoo`](https://github.com/h8d13/archinstoo).

This includes verbs like `commit` `rollback` and `discard`: keep what you tried,
boot the version before, or drop what was staged.

`nixarch` had more: `nixgen-{switch,listid,diffid,verify,remove,adopt}`.
Rollback there was just booting an older `grub` entry.

---
