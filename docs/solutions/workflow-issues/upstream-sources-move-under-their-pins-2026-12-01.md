---
title:
  Upstream sources are republished under the same URL, so a dataset release
  changes text even when the code change is additive
date: 2026-12-01
category: workflow-issues
module: packages/dataset-tools
problem_type: workflow_issue
component: dataset_pipeline
applies_when:
  - Any change under dataset/, packages/dataset-tools/ or packages/core/ that
    will reach main
  - A hash check fails in pnpm dataset:ingest, locally or in the dataset-release
    workflow
  - Someone describes a planned release as additive or schema-only
symptoms:
  - pnpm dataset:ingest all failed its SHA-256 check for five sources that had
    passed four weeks earlier
  - The pinned Berean Standard Bible zip could not be found again, not even in
    the Internet Archive
root_cause: missing_workflow_step
resolution_type: workflow_improvement
severity: high
retire_when:
  "Ingest reads sources from a copy this project stores itself, not from the
  publishers' URLs; check whether the pins in
  packages/dataset-tools/src/ingest/*.ts still name remote URLs"
tags:
  [
    dataset,
    release,
    sha256,
    pins,
    ebible,
    bsb,
    cross-references,
    reproducibility,
  ]
---

# Upstream sources are republished under the same URL, so a dataset release changes text even when the code change is additive

## Context

Every source is pinned by SHA-256. The pin proves the bytes are the ones that
were reviewed. It does not keep those bytes available: the publishers replace
the file at the same URL.

On 2026-12-01 a change that only added paragraph data needed a new release.
`pnpm dataset:ingest all` refused five sources:

| Source                           | What had changed upstream                              | Effect on the normalized text                                               |
| -------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------- |
| Berean Standard Bible (USJ zip)  | New edition; old zip gone, not in the Internet Archive | 120 verses: 63 differ only in brackets, 57 only in spacing, none in wording |
| World English Bible (ebible.org) | Republished about weekly; files dated 2026-11-24       | 46 verses and 1 heading                                                     |
| King James Version (ebible.org)  | Republished; files dated 2026-11-14                    | None                                                                        |
| OpenBible cross-references       | Data dated 2026-11-30                                  | 85 targets added, 18 removed, about 15,600 vote counts changed              |
| Jamieson-Fausset-Brown           | New zip                                                | None                                                                        |

A different zip hash did not mean different text for two of the five. It did for
the other three. Only a diff shows which.

The new Berean files also used a paragraph marker the parser did not know (`lf`)
and left a space before punctuation, so the re-pin needed parser changes as well
as new hashes.

## Guidance

1. **Run `pnpm dataset:ingest all` before starting any dataset change.** It
   shows which pins have moved while the work is still cheap to re-plan.
2. **Re-pin in both places, together.** A pin is in
   `packages/dataset-tools/src/ingest/*.ts` and in
   `dataset/resources/<id>/resource.json` (hash, `retrievedAt`, edition date,
   and the `modifications` text when the parser changed).
3. **Measure the text difference per resource before publishing.** Build the
   release locally, compare the files in its archive's normalized folder with
   the same files in the previous release archive, and report counts by kind:
   wording, brackets, spacing, added, removed. A release is public and
   permanent, so the owner decides with those numbers in hand.
4. **Expect CI to see newer bytes than you did.** The `dataset-release` workflow
   ingests from the network on every push to `main` that touches the dataset
   paths. A pin that was right when committed can fail there days later. The
   release id also contains the build date, so the id CI publishes differs from
   a local build made on another day.
5. **Old releases stay reproducible only from their archive.**
   `pnpm dataset:from-archive` rebuilds a release from its published zip and
   reproduces its id. The production deploy uses that path, so moved pins do not
   affect the release production is locked to.

## Why This Matters

The sources cannot be fetched again once a publisher replaces them. A release
built today is the only copy of today's bytes that this project controls.
Calling a release "additive" because the code change is additive hides real
changes to Scripture text and cross-reference data from the person who has to
approve a permanent publication.

## When to Apply

Every time a dataset release is planned, however small the code change.

## Examples

Finding which pins moved, without building anything:

```sh
pnpm dataset:ingest all
```

Checking that the release production is locked to still rebuilds from its
archive after pins were changed:

```sh
pnpm dataset:from-archive
```

On 2026-12-01 this printed
`release 2026-11-05-6f37c5cc: 16135 static files rebuilt` with all five pins
already changed.
