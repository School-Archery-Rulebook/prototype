---
title: About this prototype
description: What this site is, who made it, and how it works.
---

This is an **unofficial prototype**, built to show the National Archery in the Schools Program (NASP®) and state NASP® programs what an online, living rulebook could look like. It is not published, approved or endorsed by NASP® or by any state program, including Kentucky NASP® and the Kentucky Department of Fish and Wildlife Resources.

**For the rules that actually govern tournaments, use the official documents:**

- NASP®: [nasptournaments.org/rules](https://nasptournaments.org/rules)
- Kentucky NASP®: [fw.ky.gov/nasp](https://fw.ky.gov/nasp)

## What it shows

- **One source of truth.** The website is the rulebook. Printable versions would be generated from it.
- **A living document.** Rules change through tracked amendments with effective dates instead of a new PDF each year.
- **State layers.** A state's rulebook is the national rules plus that state's additions, amendments and omissions. States may only add to or tighten national rules, and the site checks that every state change says so.
- **Better writing, same intent.** Wording is clarified, but every rule keeps its official wording one click away, and anything whose meaning is uncertain is listed as an open question rather than decided.
- **Stable references.** Every rule has a permanent ID. Numbers are generated, so they never duplicate or skip.

## How it is built

The rules are stored as structured text files in a public GitHub repository. Every change is reviewed as a pull request and recorded in the repository's history. A build step checks the content (for example, that every cross-reference points to a real rule and every rule cites its source) and publishes the site with GitHub Pages.

## Copyright and trademarks

NASP® and its logo are registered trademarks of the National Archery in the Schools Program. The rule text is adapted from NASP® and Kentucky NASP® documents for review purposes. This site uses no NASP® logo.

## Suggest a change

Every rule has a **Suggest a change** link that opens a short form on GitHub, already filled in with the rule's ID. A free GitHub account is needed.
