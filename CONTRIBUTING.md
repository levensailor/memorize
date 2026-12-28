# Contributing

Thanks for helping improve Memorize.

## Create a change

1. Fork or clone the repository.
2. Create a feature branch from `main`:

```bash
git checkout main
git pull
git checkout -b feature/short-description
```

3. Make your change on that branch.
4. Push the branch to the remote.
5. Open a pull request against `main`.

## Pull request notes

Describe why the change should be added, not only what files moved. Include:

- The study or scoring problem the change solves
- Any lyric parsing or difficulty behavior that changed
- How you checked the session flow

Keep pull requests focused. Lyric feed format changes should stay compatible with `https://crutch-ios.vercel.app/api/public/lyrics`.
