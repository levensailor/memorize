# Memorize

Memorize is a fill-in-the-blank lyric study guide. It pulls the current songbook from the public Crutch lyrics feed, serves 50-verse sessions at easy, medium, or hard difficulty, and tracks scores over time.

Author: Jeff Levensailor

## What it does

- Loads songs from `https://crutch-ios.vercel.app/api/public/lyrics`.
- Studies only this set: Clap Back, Pete Davidson, Start a Fire, All Alone and Tired, I Always Have to Win, Roanoke, Golden Retriever, Humdrum 1, Ballenciaga, and Dreamcatcher.
- Picks random 3-5 line verses. The song title is the only clue.
- Blanks fewer words on easy and most words on hard.
- Asks you to type only the missing words, in order.
- Scores a verse without caring about capitalization or punctuation.
- Stores session history in Neon and shows missed songs more often.

## Deployment

1. Create a Vercel project from this repository.
2. Add a Neon Postgres store from the Vercel Marketplace.
3. Set `DATABASE_URL` and `LYRICS_FEED_URL` on the Vercel project. `LYRICS_FEED_URL` should be `https://crutch-ios.vercel.app/api/public/lyrics`.
4. Deploy. The app creates its tables on first use. You can also run `db/001_init.sql` against the Neon database.
5. Open the production URL. No login is required.

## Public assets

- Study app: [https://memorize-dusky.vercel.app](https://memorize-dusky.vercel.app)
- Lyrics source: [https://crutch-ios.vercel.app](https://crutch-ios.vercel.app)
- Login instructions: none. Anyone with the study URL can start a session. Progress is shared for this app.

## Local notes

This project is meant to build on Vercel after a push to `main`. Do not rely on a local server for production checks.
