# Module 8: Releasing and Publishing

## Goal

Publish The Reading Room in a way you can verify, trace and, if necessary, reverse.

## Why it matters

"It said success" is not evidence. A release is the moment your work becomes what people actually see, so it deserves a short, repeatable routine with proof at the end. Done well, a release is uneventful.

## Concepts

### The pipeline

```
source  ->  build  ->  test  ->  publish  ->  verify
(src/)    (build.sh)  (npm test)  (artifact)   (sha256)
```

Each stage feeds the next. We edit only `src/`; `dist/index.html` is generated and never edited by hand.

### Publish only from main, after merge

Publish only from `main`, after the pull request is merged and the tests pass (Module 5). That way what is live always corresponds to reviewed source. Publishing from a branch means the live page may contain something nobody approved.

### Verify what is live

After publishing, fetch the live file and compare its sha256 fingerprint with `dist/index.html`. Matching hashes mean identical bytes. This is the same technique we used to prove the file split (Module 2), now applied to the live artifact.

### The release log

`docs/releases.md` records each publish: date, artifact version, git commit and what changed. It answers "what is live, and where did it come from?" without detective work.

### Versions and rollback

There are two safety nets. The artifact keeps a **version history**, so a previous published version can be restored. Git keeps the **source of every release**, so you can check out the exact commit, rebuild and republish. Rolling back is therefore never guesswork.

### Release tags

A tag (`git tag`) is a permanent, human-friendly label on a commit, such as "v1.3". Normally a release would be tagged and the tag pushed. Tag pushes are refused from this cloud session, so we record releases in `docs/releases.md` instead. The log carries the same information: a name, a date and a commit.

### Token economy

`dist/index.html` is about 1.2 MB. Pasting it into the conversation would be slow and wasteful. Instead Claude uses the artifact tools' publish-from-files tool, which sends the file straight from disk. The bytes never pass through the conversation (Module 4).

## What we did in this project

1. Merged the change to `main` through the pull request, then built and ran the tests.
2. Published `dist/index.html` with the publish-from-files tool. The result was artifact version `1796635031-d701`.
3. Fetched the live file and checked its sha256 against `dist/index.html`. They matched (`dc366af4...`).
4. Recorded the release in `docs/releases.md`.

The publish also taught us something about the app. It relies on the artifact runtime's capabilities:

- Claude calls (`sample`), used for the librarian features.
- Text-to-speech.
- Dictation.
- An owner-only account database holding notebooks, refresh, journey, state, wishes and additions.

None of these exist in offline tests, so the tests must **stub** them, replacing each with a harmless stand-in. This is worth remembering whenever a test passes offline but the live page behaves differently.

One practical detail: publishing a page that uses the database gives it no automatic gallery thumbnail. You can set one from the artifact's Share menu.

## Release checklist

| Step | Check |
|---|---|
| On `main`, up to date | `git status` clean; `git pull --ff-only` |
| Build | `./build.sh` succeeds |
| Test | `npm test` passes |
| Look | Screenshot of any visible change |
| Publish | Publish `dist/index.html` as `index.html` |
| Verify | Live sha256 equals `dist/index.html` |
| Record | New row in `docs/releases.md` |

## Exercise

1. Open `docs/releases.md` and pick the latest entry.
2. Open the artifact's version history and find the version `1796635031-d701`.
3. Match them up: does the date agree? Does the recorded commit correspond to a merge on `main`?
4. Ask Claude to compute the sha256 of `dist/index.html` and compare it with the prefix recorded above.
5. Explain, in your own words, how you would roll back if the latest version were faulty.

## Key takeaways

- Source, build, test, publish, verify: in that order, every time.
- Publish only from `main` after merge.
- Trust the fingerprint, not the success message.
- Log every release: date, version, commit, change.
- Rollback relies on two histories: the artifact's versions and git's commits.
- Tag pushes are refused here, so `docs/releases.md` is our release record.
- Publish from files to keep large bytes out of the conversation.
- Offline tests must stub the runtime's capabilities.
