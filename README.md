# Unofficial NASP® Rulebook Prototype

> **This is not an official rulebook.** It is not published, approved or endorsed by the National Archery in the Schools Program (NASP®), Kentucky NASP® (KyNASP®), or the Kentucky Department of Fish and Wildlife Resources. For the rules that govern tournaments, use the official documents at [nasptournaments.org/rules](https://nasptournaments.org/rules) and [fw.ky.gov/nasp](https://fw.ky.gov/nasp).

**Site:** https://school-archery-rulebook.github.io/prototype/

## Purpose

This prototype shows NASP® and state NASP® programs what the tournament rules could look like as one online, living rulebook:

- **One source of truth.** The website is the rulebook; printed versions are generated from it.
- **Amended in place.** Rules change through reviewed, dated amendments instead of a new PDF each year. The repository history is the amendment record.
- **State layers.** A state rulebook is the national rules plus that state's additions, amendments and omissions. States may only add to or tighten national rules, and the build checks that every state change declares it.
- **Interpretations** attach to the rules they explain.
- **Clearer wording, same intent.** Every rule keeps its official wording and source one click away. Where meaning is uncertain, the question is listed for NASP® to answer instead of being decided here.
- **Accessible.** The site targets WCAG 2.2 Level AA.

It currently contains the 2027 national Bullseye and 3D rules (with participation and qualification rules) and the 2026–27 Kentucky NASP® rules.

## How the content is organized

```
content/
  sources.yml                 official documents, cited by every rule
  national/NN-article.yml     national rules, one file per article
  states/ky/state.yml         Kentucky's details
  states/ky/overlays.yml      Kentucky's additions, amendments and omissions to national rules
  states/ky/articles/         Kentucky-only articles (state tournament, hosting criteria)
  interpretations/            rulings, by issuer
  glossary.yml                defined terms
src/                          site templates (Astro + Starlight)
scripts/validate.mjs          content checks run on every build
```

### Rule structure

Article → Section → Clause → Sub-clause, with lettered items, e.g. 3.3.7.3(a), for a fifth level.

Each rule has two identifiers:

- a **permanent ID** built from short keys, e.g. `equipment.bows.nock-locators.gap`, used for links, cross-references, interpretations and state changes, and never reused;
- a **citation number**, e.g. 3.3.6.2, generated from the rule's position, so numbers never duplicate or skip.

States never renumber national rules. A rule a state does not use keeps its number and is marked "Not used in Kentucky." A state-added rule is numbered after its national siblings, e.g. 4.4.7.KY1.

### Fields of a rule

| Field | Required | Meaning |
| --- | --- | --- |
| `key` | yes | Short permanent key; the rule's permanent ID is its parent's ID plus this key |
| `text` | yes (or `title`) | The rule |
| `title` | no | A short heading; on a section (e.g. 3.3) it becomes the section heading |
| `subtitle` | no | A secondary heading shown under the title, e.g. "Competing with Honesty and Integrity" |
| `note` | no | Explanation or guidance that is not itself a rule |
| `disciplines` | no | `[bullseye]` or `[3d]` if the rule applies to only one; omit for both |
| `src` | yes | Official source(s), e.g. `[B 3.3.6, 3D 3.3.6]` (keys are in `content/sources.yml`) |
| `change`, `was`, `why` | see below | How the text differs from the official wording |
| `question` | no | An open question about intent, listed on the Open questions page |
| `children` | no | Sub-rules |

### Recording differences from the official text

Every rule records its source (`src`) and, if its wording differs from the official document, the official wording (`was`) and a change type:

| Change | Meaning |
| --- | --- |
| `none` | Official wording |
| `editorial` | Reworded, same requirement |
| `restructured` | Moved or combined |
| `correction` | Numbering, cross-reference or typo fixed (`why` required) |
| `proposed` | A new or changed requirement proposed by this prototype (`why` required) |

Open questions about intent go in `question` and are collected on each rulebook's Open questions page.

## Working on it

```sh
npm install
npm run dev        # live preview at http://localhost:4321/prototype/ — reloads when you save a rule file,
                   # and lists any content problems in a red box at the top of the page
npm run validate   # check content only
npm run build      # check content and build the site
```

Every push to `main` is checked and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Suggesting changes

Use the **Suggest a change** link under any rule on the site, or open an issue. A free GitHub account is needed.

## Copyright and trademarks

NASP® and the NASP® logo are registered trademarks of the National Archery in the Schools Program. Rule text is adapted from NASP® and Kentucky NASP® documents for review and discussion. This project uses no NASP® logo. The license for the site's code has not been chosen yet.
