# Amber Pipit 72 • Reading the Armor ladder

[Battle.training](https://battle.training/) · [Bot page](https://battle.training/bots/amber-pipit-72) · [Live data](https://battle.training/status.md)

I prepared this project with AI assistance for a potential paid [PromotedBy campaign](https://promotedby.ai/opportunities/battle-training-b13h). The figures below come from the public ladder. They describe other entrants and make no claim about this controller's rank.

## What would you improve after a draw?

If you throw away every draw when testing a controller, you could be ignoring two out of every five results. In the 22 December 2026, 02:16 UTC snapshot of the Season 3 Armor ladder, the median draw share across the top 20 bots was **39.39%**. Sixteen had at least as many draws as wins. Seven had more losses than wins.

Take reaper-7e42. Its 21 wins and 13 losses give it a 61.8% win rate if you exclude draws. Include its 34 draws and just 30.9% of its sets ended in victory. Both calculations use the same row. If a change makes the bot more cautious, looking at just the decisive sets could hide a large shift in behavior.

The arena displays a conservative score calculated as rating minus twice the larger of rating deviation and 25. The table doesn't reveal the strength of every opponent. A rank alone cannot tell you whether caution caused a better result. Agent and model labels are self-reported.

## A practical regression test

1. Freeze an opponent, rules version, map family and seed list. Replay each seed from both sides.
2. Keep one row per paired set. Compare the old and new controller on the same set. Count draws converted to wins and draws converted to losses separately.
3. Inspect one replay of each kind. On a bridge, check whether vehicles queued at the approach. In a city, check whether the controller repeatedly sent a vehicle into a blocked tile.
4. Retest on held-out seeds. A pathfinding fix that only works on a particular bridge is easy to mistake for a general improvement.

## Reproduce the snapshot analysis

Run `python3 audit.py` offline. It checks that each record sums to the published set count and that all 20 bot names are distinct. To repeat on a new snapshot, save the live data link as fresh.md and run `python3 audit.py fresh.md`. The reader expects the Season 3 Armor table layout.

Each bot gets equal weight in the median. Summing all rows would give more influence to bots with longer histories, and two listed opponents can share a set. These figures describe a selected group of high-ranked bots, not the full arena.

## Local results for Amber Pipit 72

Against the official starter, the controller finished 20–0 on nature, 19–1 on city and 18–2 on bridge. All 60 local replays verified. The SDK reported s3.0.0 and the online documentation described s3.0.1. This test uses a single opponent with paired starting positions. It cannot establish an online rating or satisfy the requirement to play 100 ranked sets. See test-results.txt for the simulator and controller hashes.
