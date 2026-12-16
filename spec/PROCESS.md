# How FundSpec changes

This is a lightweight process for a draft specification with a small number of
maintainers. It will need to grow if the specification is adopted. Proposals to
change the process itself follow the same steps.

## Principles

- **The specification text is the source of truth.** The JSON Schema, the
  examples, the validator and the website follow it. Where they disagree, the
  text governs and the disagreement is a bug.
- **Small core.** A field is added when investors need to state something and
  software can act on it. "It might be useful" is not enough.
- **Never guess.** A change must not make it easier for software to mistake
  silence for an answer, or an unsupported version for a supported one.
- **No claims the project cannot back.** The specification does not imply
  registration, endorsement, verification or adoption that does not exist.

## Proposing a change

1. **Open an issue** using the "Propose a change to the specification"
   template. Describe the problem before the solution, and include a fictional
   example.
2. **Discussion.** Anyone may comment. A maintainer labels the issue
   `accepted`, `needs-work` or `declined`, with a reason. Substantive proposals
   stay open for comment for at least 14 days before they are accepted.
   Editorial fixes (typos, wording that does not change meaning) can be
   accepted at once.
3. **Pull request.** An accepted proposal is implemented in one pull request
   that changes, together:
   - the specification text in `spec/<version>/fundspec.md`
   - the schema in `spec/<version>/schema.json`
   - the examples in `examples/`, including a broken example where a new rule
     can be violated
   - the validator in `validator/` and its tests
   - `CHANGELOG.md`
4. **Review.** A maintainer other than the author approves the pull request.
   While there is a single maintainer, the 14-day comment period stands in for
   the second review.

## Versions

- A version is identified by the string in a profile's `fundspec` member, such
  as `"0.1"`.
- **A published version does not change meaning.** Once a version is published
  at `fundspec.org/spec/<version>/`, changes to it are limited to corrections
  that do not make a valid profile invalid or change what a valid profile
  means. Everything else goes into a new version.
- **Before 1.0, any new version may be incompatible** with the one before it.
  Each gets its own directory under `spec/`, its own schema URL and its own
  page. Earlier versions stay online.
- Software refuses versions it does not support. A new version is therefore
  costly for everyone who has published a profile, and is not made lightly.

While v0.1 is a draft for public comment, it may still be edited in place in
ways that break compatibility. That period ends when v0.1 is declared final, or
when it is replaced by a later draft. The changelog records every such edit.

## What is out of scope

- Listing, ranking or endorsing investors.
- Operating a registry or crawler.
- Verifying that a profile's claims are true.

Proposals in these areas will be declined, however well made. They can be built
on top of the format by anyone.

## Maintainers

Maintainers are the people with write access to
<https://github.com/fundspec/fundspec>. Decisions are made in public, in the
issue or pull request concerned.
