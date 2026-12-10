# Deep Cuts

Deep Cuts is a seven-track music guessing game with an animated SVG record shop. The ten-second clock starts when the preview plays. Players can try multiple titles before the clock runs out. The question panel disappears at the end of each track so players can see the vinyl flicks and score count up after a correct answer. A centered three-second countdown then leads into the next track or the results overlay.

The results screen compares scores and correct guesses against 500 fictional players in `standings.js`. The bell curve is fitted to the sample scores, and each percentile counts sample players with a strictly lower result.

Completing the crate saves the score, rankings and track-by-track results in a cookie on that browser. Returning on the same London calendar date opens the saved results. The next daily crate becomes available at midnight in London.

## Preview locally

Run `python -m http.server 8000` from the project directory and open `http://localhost:8000`. The site uses browser JavaScript modules and needs an internet connection to load iTunes previews.

## Set the daily lineup

Edit `lineups.js`. Add a `YYYY-MM-DD` key to `lineups` with seven tracks in difficulty order. Dates follow the Europe/London calendar. On dates without an entry, the starter crate plays again. Each track has a `title`, `artist`, and `decade`, plus optional `search` and `aliases` fields for a custom iTunes search and alternative accepted titles.
