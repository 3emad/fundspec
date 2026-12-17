# Contributing to FundSpec

Thank you for looking. FundSpec v0.1 is a draft for public comment, and the
most valuable thing you can do is tell us where it does not fit how you invest,
raise or build.

## Ways to help

- **Comment on the draft.** Open an
  [issue](https://github.com/fundspec/fundspec/issues/new/choose). Say what
  you could not express, or what software would get wrong.
- **Report a problem** in the specification text, the schema, the validator,
  the generator or the website.
- **Try publishing a profile** on your own domain and tell us what was hard.
- **Send a pull request** for a fix. For anything that changes the
  specification, open an issue first.

Issues are public. Do not paste a profile containing anything you would not
publish.

## Changing the specification

The specification changes through the process in
[spec/PROCESS.md](spec/PROCESS.md). In short: open an issue describing the
problem, wait for it to be accepted, then send one pull request that changes
the specification text, the schema, the examples, the validator and the
changelog together.

The specification text is the source of truth. The tests check that the schema,
the examples and the validator's vocabularies agree with it, so a change to one
without the others fails.

## Working on the code

You need Node.js 24 LTS (see `.nvmrc`) and npm.

```sh
npm ci
npm run dev       # the site, with reload
npm run verify    # typecheck, tests, build and the built-site check
```

`npm run verify` is what CI runs. Please run it before opening a pull request.

Where things are:

- `spec/v0.1/` holds the specification and schema. The website renders these
  files directly; there is no second copy to keep in step.
- `examples/` holds fictional profiles. Adding a file there adds it to the
  tests. To show it on the website, add an entry in
  `website/src/lib/sources.ts`, and embed it in the specification's Examples
  section if it is a valid profile.
- `validator/src/` holds the reference validator (`validate.ts`), the matcher
  (`match.ts`) and the vocabularies (`vocab.ts`, `regions.ts`).
- `website/src/` holds the site. `lib/` contains logic with no DOM access,
  which is unit tested; `scripts/` contains the small browser scripts that
  call it.

## Ground rules

- **Examples are fictional.** Use made-up names and the reserved domains from
  RFC 2606 (`.example`, `example.com`). Do not add a real investor's profile,
  and do not describe a real investor's criteria.
- **Adopters need a live profile.** The README lists investors who publish a
  profile. Add a row only for a profile that is served over HTTPS from the
  domain in its own `website` member and passes the validator with no errors,
  and put the date you checked it in the row. Do not list an investor who
  intends to publish, and do not describe a listed investor as verified or
  endorsed.
- **No overclaiming.** Do not describe FundSpec as registered, endorsed,
  supported by a product or verified unless that is true and you can cite it.
- **No score.** The matcher reports match, conflict or confirm with evidence.
  It does not rank investors or predict outcomes, and changes that add a score
  will be declined.
- **Nothing leaves the browser.** The generator and validator must not send
  profile data anywhere. The site has no server, analytics or third-party
  scripts.
- **Keep it accessible.** Forms have labels, controls work from the keyboard,
  status is never conveyed by colour alone, and motion respects
  `prefers-reduced-motion`.

## Style

- TypeScript, strict. Prefer small pure functions that can be tested.
- Plain language in the specification and on the site. BCP 14 key words
  (MUST, SHOULD, MAY) appear only in the specification, in capitals, and only
  where a requirement is meant.
- One change per pull request.

## Licence

The specification, schema and examples (`spec/`, `examples/`) are dedicated to
the public domain under CC0 1.0. Everything else is under the MIT licence. See
the README.

By contributing you agree that your contribution is released under the licence
that applies to the files you change, and that you have the right to release it
that way.
