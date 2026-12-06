---
date: 2026-12-03
title: Chess asymmetry
description: What is a draw worth, and to whom?
tags: [games]
---

## Abstract

> As the standard of play rises, all the way up to top engine level, the number of
> decisive games approaches zero, and the proportion of White wins among those decisive
> games approaches 100%.
>
> [First-move advantage in chess](https://en.wikipedia.org/wiki/First-move_advantage_in_chess),
> Wikipedia

[Computer chess](https://en.wikipedia.org/wiki/Computer_chess) is something that has
always piqued my interest.

It is not solved: only positions with seven pieces or fewer are solved exactly.[^tb]
What we have is closer to the "draw death" players feared: engines at 3600 Elo draw
91% of their games.

Every one of those draws is scored 0.5 for both sides, as if the game were
**symmetric**. White moves first, so it is not.

My thesis: a draw should be worth more to the side that was defending
and less to the other.

That splits into three separate asks:

1. **Report:** show the per-color split in test results (start position or balanced
   book).
2. **Search:** key the draw value to color and type of draw.
3. **Training:** label drawn games by who was defending, the type of draw and opening
   balance.

## Preface

How did we get here?

This work began not with Stockfish or draw theory, but with a joke patch to
[GNU Chess](https://www.gnu.org/software/chess/).

[@divVerent](https://github.com/divVerent)'s
[`but_en_passant`](https://github.com/divVerent/gnuchess/tree/but_en_passant) branch
patches it to (almost) always capture en passant, unless the king would get mated.[^ep]

This engine is comedic in spirit (en passant is a running meme in chess culture), but the
strategy it produces is surprisingly entertaining. It plays aggressively, promotes pawns
for style, and never passes up an en passant capture.

The key realization came from watching it lose: GNU Chess, even patched, is a weak engine
by modern standards, but it had a "personality" (especially as White, since it had the
first-move advantage and would end games in style).

<img width="1422" height="878" alt="en_passant patch endgame" src="{{ '/assets/media/en-passant.png' | relative_url }}" />

*Example of how the en_passant patch plays late games (~2.3k Elo)*

The natural next step was to apply the same to a modern engine: give it a "personality"
somehow. Color is the simplest one: play White like White and Black like Black.

I have a vivid childhood memory of playing chess with my grandmother, where I had googled
[Scholar's Mate](https://en.wikipedia.org/wiki/Scholar%27s_mate) and she never played
with me ever again.

The pattern works for both colors, on f7 for White and on f2 for Black, but White
always gets there one move sooner. The first-move advantage in miniature.

## Chess is asymmetrical

In [draw theory](https://en.wikipedia.org/wiki/Draw_(chess)), there are a few
interesting concepts that can be taken:

- Threefold repetition, **if initiated by White**, should be penalized: not at the rule
  level but at the engine "target" level. (**A response to:** Qi, C. (2026).
  *Asymmetric reformulation of draw rules in chess and its implications for game theory:
  Repetition as loss for White.* [arXiv:2604.03683](https://arxiv.org/abs/2604.03683))

- Black is at a disadvantage, so the engine needs to accept the draw as
  a (more) positive outcome.

- **Engines score every draw the same.** Even 3000+ rated Stockfish dev
  builds score a draw as 0.5 (exactly half a win, half a loss), and none of them
  adapt their play based on color. The closest thing was `contempt`, which favored the
  engine's own side, not a color; it stopped working with NNUE and was removed in 2021.
  Its successor `optimism` ("similar in spirit to the old 'Contempt' idea") lasted from
  November 2021 until it was
  [removed](https://github.com/official-stockfish/Stockfish/commit/aa49a249a7)
  on 2026-11-22. The LTC test that removed it: 146,635 draws in 302,070 games (48.5%).

Engines play both colors the same because of how they are built: the training
openings, the SPRT test methodology and the NN training.

Valuing a draw by color already exists for humans: Armageddon gives Black draw odds,
and Ed Epp proposed scoring draws 0.4–0.6 so that White and Black have the same
expected score.

Larry Kaufman is "all for this idea", while admitting "the benefit would be small,
most games would have the same outcome".[^epp]

I argue that between the best engines scoring should be 0, X, 1, where X is the defender's
share of a draw and the attacker gets 1 − X. At move 0 the defender is always Black.
X rises above 0.5 the worse the defender's position was and the more the draw was
forced on the board (repetition, perpetual, stalemate) rather than drifted into
(50-move rule, adjudication). 

From White's side this is *"draw aversion"* or aggression; from Black's, 
*"draw seeking"* or survival.

After move 0, "defender" can mean three things:

- **Start:** who began behind (Black, or whoever the book puts there).
- **Defense:** who was actually worse, by how much and for how long.
- **Ending:** who had the edge at the draw, and who forced it.

Color only answers the first. When they disagree, X goes by the defense: if Black is
ahead by move 12 and White forces a repetition on move 30, White held.

But again, in "perfect play" this is the less common case. In 114,254 CCRL games
between 3500+ engines, the engines play 53 moves on average once the book ends. Going
by their own evals, White is ahead for 33 of those, Black for 8, and 12 are dead
level.[^ahead] Among the draws, Black is never ahead in 54%, and ahead for longer
than White in 18%.

### Developers already know

High draw rates (86%+ at Fishtest LTC in 2020) were reported as hurting the search for
Elo gainers (see
[official-stockfish/Stockfish#2953](https://github.com/official-stockfish/Stockfish/issues/2953));
the maintainers answered that draws make SPRT tests pass faster. The test also cannot
distinguish between "winning more" and "losing less": under 1/½/0 they are the same
Elo.

The closest they got (in my opinion), from
[@Alayan-stk-2](https://github.com/Alayan-stk-2):

> "high draw rate is not only associated with strong play, it's also associated with
> safe play"

### "The eval already sees it"

Per-color contempt was tried in 2018
([#1377](https://github.com/official-stockfish/Stockfish/pull/1377), "Separate contempt
for white and black") and closed unmerged. Komodo has a
["Contempt for White"](https://help.chessbase.com/Komodo/15/Eng/000038.htm) option that
pins contempt to one color, but it is meant for analysis. The objection, from
[@atumanian](https://github.com/atumanian):

> "The evaluation function already predicts white's starting advantage, so it's
> pointless to use contempt for this purpose"

Fair: the eval sees the advantage. But my point is about the test, not the eval.

A per-color signal gets folded away at every layer before anyone can look at it:

- **Net:** NNUE input is from the side to move's point of view, "agnostic of the actual
  color".[^nnue] The net does not know which color it is playing.
- **Search:** a draw is worth the same for either side (`value_draw` in `search.cpp`).
- **Pairs:** each opening is played twice with colors swapped and only the pair is
  scored, so two draws and a win plus a loss land in the same bucket. By design:
  "The point of a game pair is precisely to remove the dependence on color or bias"
  ([@sscg13](https://github.com/official-stockfish/Stockfish/discussions/6736)).
- **Book:** the current book has "both white and black advantage around +- 1.0",[^uho]
  so the side with the edge is set by the opening, not by the color.

A patch that gains as one color and loses as the other nets out in the pair score.

The sharper version came from [@vdbergh](https://github.com/vdbergh) in
[my own discussion](https://github.com/official-stockfish/Stockfish/discussions/6736):

> "whether a draw is desirable or not is a function of the evaluation of the position
> and this is precisely what SF computes."

He is right that "every Black draw gets a bonus" double-counts when Black is the one
ahead. Color only says who started behind: a proxy for the side that carried the
deficit, good for as long as the two agree.

Stockfish does turn its eval into win/draw/loss odds, but that model has two inputs,
the eval and the material left on the board, and is the same for both sides.[^wdl]
It says how likely a draw is, not how it was reached.

So how about BlackFish and WhiteFish, let's call it: [Tui and La](https://hero.fandom.com/wiki/Tui_%26_La).

## Trajectory

Why should two identical final positions get the same reward if the paths that led to
them were completely different?

For the eval they should: it predicts what comes next, and that depends only on the
position. The reward is another matter: it scores the game that was played. The rules
already look at the path: threefold repetition and the 50-move rule are about the
history, not the board.

What the eval does not carry is the trajectory: who forced the draw, from how bad a
position, and how. A perpetual check found a queen down and a 150-move shuffle are both
labelled 0.5.

The closest anyone got, in
[Stockfish#2953](https://github.com/official-stockfish/Stockfish/issues/2953), from
[@nickolasreynolds](https://github.com/nickolasreynolds):

> "When both engines draw an opening, the better engine draws in fewer moves
> (on defense.)"

It already says "on defense", and from the start position that side is usually
Black. For White the count runs the other way: the longer it keeps the draw away, or
the faster it converts, the better.

"Fewer moves" there compares two engines defending the same opening. It is not a rule
that short is good. Move count is relative to the type of draw, and how short is good
depends on how bad the position was: from a lost one, a draw is worth it at any length
([Example B](#example-b) took 55 moves).

The quote is an observation about strong engines, not proof that rewarding short draws
produces them: reward early repetition carelessly and you may just get engines that
bail out.

### Where the label comes from

I asked how this would work in practice in
[Reckless#987](https://github.com/codedeliveryservice/Reckless/issues/987). Two things
from [@jbienvenue](https://github.com/jbienvenue) there: nets are trained "to target
a mix of the outcome of the game and the score", so the outcome label is where a draw
gets its value; and "datagen games are adjudicated", so few of them run to a natural
draw.

In search this is easy: the engine knows its color and the move count, which is where
my experiment acts. In training there is a catch: the eval is a function of the
position. It cannot see who started behind or how the draw came about, so a label
that depends on the history averages out over similar positions.

Two ways out: give the net the missing input (color, at least), or a separate output,
the way Leela's moves-left head predicts how many moves remain.[^mlh]

## How Fishtest measures

### Openings

Fishtest currently defaults to `UHO_Lichess_4852_v1.epd`.

- **UHO** = "Unbalanced Human Openings": positions taken from real human games,
  not engineered.
- **4852** = positions picked for a model draw rate between 48% and 52%, with
  White or Black ahead by around 1.0.[^uho]

The questions worth separating:

- (a) can White generate an edge from a balanced position
- (b) can Black defend a disadvantage
- (c) can either side play well from equality

As Black, openings matter even more (building a middlegame that CAN draw).
I believe with asymmetry you can have "adaptive best books" for each color.

### Paired games

Fishtest plays every opening twice with swapped colors, then scores the pair:[^sfpr]

- LL: lost both = 0
- LD/DL: lost one, drew one = 0.25
- DD/WL/LW: drew both, or split win+loss = 0.5
- WD/DW: won one, drew one = 0.75
- WW: won both = 1.0

The pair result DD = 0.5 = neutral.

A Black-only improvement still counts (LD becomes DD, 0.25 → 0.5). What is lost is
the attribution: the pair does not say as which color.

LLR treats WD and DW symmetrically by color. A pair where New won
as Black and drew as White is treated the same as winning as White and drawing as Black,
but those have different meanings under the draw asymmetry theory.

The pair system exists to eliminate color noise by averaging it out, for "a substantial
saving of testing resources".[^fmath] For Elo that is the right call.
**For a different objective, the color noise IS the signal.**

The fix is not patching any scoring system. A patch made by a contributor might
already hold a per-color signal, and no new games are needed to see it: every pair
has one game per color, so the split only needs counting.

I'm not asking to change SPRT decisions, just to report the per-color split next to
the pair vector. A Fishtest
[run](https://tests.stockfishchess.org/api/get_run/640cf2c12644b62c3394d821) stores
wins, losses, draws and the five pair counts, nothing by color.

The split is meant for games from the start position or a balanced book, where the
side that starts behind is Black. With an unbalanced book the opening picks it instead.

Testing an engine that plays only one color is a different experiment. For that,
[`fastchess`](https://github.com/Disservin/fastchess), the tool Fishtest workers
(CPU contributors) run SPRT games with, has a `-noswap` option, and so do other tools
like `cutechess-cli`.

## Analogy

A useful way I tend to think about it is **price equilibrium.**

White is the seller: it sets the opening price with first-move
initiative and should be trained to convert that advantage,
treating any draw as a failure to extract value.

Black is the buyer: the market is priced roughly 54–46 against it,[^fma]
so reaching a draw means Black negotiated a (better than) fair deal.

From the buyer's perspective, paying fair price (a draw) is a win
when the market is rigged against you.

Black's strategy is to force the game toward this equilibrium.

White's strategy is to prevent it.

Today both sides pay the same price for a draw: 0.5. X moves that price, and both
sides agree on the split (X and 1 − X).

The spread is between types of draws: from which position, in how many moves,
with a deficit or an advantage.

### The trade

This is a different objective from Elo.

Win > draw > loss holds whatever a draw is worth, so the draw value only changes
risk appetite under uncertainty: contempt keyed to color.

My target is best against best, and between equal engines under 1/½/0 scoring any
other draw value loses Elo by construction. Fishtest measures something else.

What I want is engines that play their side: White converting faster, Black holding
more draws. Whether that adds up to more decisive chess overall is an open question.

## Statistics

### Humans

In traditional human-to-human chess,
[it is a fact](https://en.wikipedia.org/wiki/First-move_advantage_in_chess):

- Chessgames.com database (739,769 games, as of 2015): White scores 54.95%
- New In Chess Yearbook 2000 (731,740 games): White scored 54.8% overall
- Jeff Sonas (266,000 games, 1994-2001): White scored 54.18%

It shows inside drawn games too: over 73,444 elite games, White is still ahead by
0.14 ± 0.01 pawns on average in the games that end in a draw.[^ribeiro]

### Engines (CCRL)

[CCRL](https://computerchess.org.uk/ccrl/4040/) means "Computer Chess Rating Lists";[^ccrl]
it also uses symmetric scoring.

Across the 2.3M games by 4,497 programs in the snapshot I split (the list has grown
since[^ccrl]), the white-wins rate is ~45% higher than the black-wins rate (29.7% vs
20.4%) across nearly 20 years of engine-vs-engine play (any generic book, 12
moves/side depth max).

Now split it per Elo bucket (average of White's and Black's Elo):

| Elo  | Games   | White | Draw  | Black | White score |
|------|---------|-------|-------|-------|-------------|
| 1500 | 4,919   | 41.7% | 21.1% | 37.2% | 52.2%       |
| 1600 | 4,478   | 43.3% | 17.9% | 38.7% | 52.3%       |
| 1700 | 5,636   | 43.6% | 18.5% | 37.8% | 52.9%       |
| 1800 | 13,328  | 41.8% | 20.3% | 38.0% | 51.9%       |
| 1900 | 20,657  | 41.8% | 21.5% | 36.6% | 52.6%       |
| 2000 | 27,047  | 41.5% | 22.5% | 36.0% | 52.8%       |
| 2100 | 43,290  | 40.9% | 24.4% | 34.7% | 53.1%       |
| 2200 | 52,545  | 40.0% | 26.5% | 33.6% | 53.2%       |
| 2300 | 72,054  | 39.2% | 28.1% | 32.7% | 53.2%       |
| 2400 | 96,728  | 38.7% | 29.6% | 31.7% | 53.5%       |
| 2500 | 113,095 | 37.9% | 31.6% | 30.5% | 53.7%       |
| 2600 | 144,890 | 36.5% | 34.6% | 28.9% | 53.8%       |
| 2700 | 147,442 | 35.7% | 37.2% | 27.1% | 54.3%       |
| 2800 | 169,851 | 34.1% | 40.9% | 25.0% | 54.6%       |
| 2900 | 168,694 | 33.4% | 42.8% | 23.8% | 54.8%       |
| 3000 | 178,950 | 31.6% | 47.0% | 21.3% | 55.2%       |
| 3100 | 186,648 | 29.3% | 52.1% | 18.7% | 55.3%       |
| 3200 | 171,001 | 28.6% | 53.7% | 17.7% | 55.4%       |
| 3300 | 164,093 | 25.4% | 60.5% | 14.1% | 55.7%       |
| 3400 | 182,140 | 21.7% | 68.0% | 10.3% | 55.7%       |
| 3500 | 285,276 | 14.2% | 81.7% | 4.1%  | 55.0%       |
| 3600 | 63,298  | 7.9%  | 91.0% | 1.1%  | 53.4%       |

The population-average white score is 54.6%; the 3600-Elo bucket sits at 53.4%,
~1.2 pp below. That has to happen: with 91% draws White's score cannot exceed 54.5%.
It reads as "the start position is a draw and strong engines hold it" just as easily
as "White is failing to convert".

If the first reading is right, a Black draw is par, not an achievement. Asymmetric
scoring is then a convention, like draw odds or komi: a choice about what to reward,
not something engines get wrong.

White's share of the decisive games does keep rising: 53% at 1500, 60% at 3000,
88% at 3600.

### Engines (AlphaZero)

Same pattern in AlphaZero's 1,200 games against Stockfish 8, split by the color
AlphaZero played:[^az]

| AlphaZero as | W   | D   | L  | D%    |
|--------------|-----|-----|----|-------|
| White        | 242 | 353 | 5  | 58.8% |
| Black        | 48  | 533 | 19 | 88.8% |

Even the stronger engine mostly draws as Black.

Against itself it goes further: in 10,000 AlphaZero self-play games, 98% were draws
and White won 86% of the decisive ones.[^brams]

### Chess960

It holds outside the standard position too: Barthelemy ran Stockfish over all 960
Chess960 starting positions and measured +0.33 ± 0.12 pawns for White on average,
with 959 of the 960 favoring White.[^c960]

## Perception

Perception of a scorecard: let's take Magnus Carlsen's Lichess history
under the username [`DrNykterstein`](https://lichess.org/@/DrNykterstein) (known
for creating chaos even as Black), split by color:

| Color | Games | W    | W%     | D   | D%    | L    | L%     |
|-------|-------|------|--------|-----|-------|------|--------|
| White | 5229  | 3779 | 72.27% | 352 | 6.73% | 1098 | 21.00% |
| Black | 5221  | 3428 | 65.66% | 482 | 9.23% | 1311 | 25.11% |
| Total | 10450 | 7207 | 68.97% | 834 | 7.98% | 2409 | 23.05% |

> There is a ~2.5 pp positive delta in draws as Black,
> even though it's already remarkably low.
> And about a ~7 pp positive delta on wins as White.

Now this is highly impressive, well, it's the best player in the world...

But what if his score was closer to:

| Color | Games | W   | W%    | D    | D%     | L   | L%    |
|-------|-------|-----|-------|------|--------|-----|-------|
| Black | 5221  | 280 | 5.36% | 4699 | 90.00% | 242 | 4.64% |

It's less impressive and sexy, sure, but is technically still "winning": 50.4%,
against the 70.3% he actually scores as Black.

Against weaker opposition a draw as Black is a bad result, so what a draw is worth
depends on opponent strength first and color second. That is why the target is best
against best: when both sides are equal, color is what remains.

And the average game length, in moves:

| Color | All  | W    | D    | L    |
|-------|------|------|------|------|
| White | 42.3 | 39.6 | 59.4 | 46.1 |
| Black | 43.1 | 40.4 | 57.7 | 44.7 |
| Total | 42.7 | 39.9 | 58.4 | 45.4 |

> He wins about a move faster as White, and his draws as Black are about two moves
> shorter.

### Experiment

All games are available at [lichess.org/@/h8d13](https://lichess.org/@/h8d13)

Engine: patched Stockfish with `BlackDrawValue`, `BlackLMRBias`, `BlackRepPenalty`

(Grid tested on self-play vs Stock)

In about 24h the engine played, **only as Black:**

177 games: 19W / 155D / 3L

```text
Rating: 2204 → 2850 (+646)
Win rate: 10.7%
Draw rate: 87.6%
Loss rate: 1.7%
```

Game length, in moves:

| Result | Games | Avg  | Median |
|--------|-------|------|--------|
| W      | 19    | 56.1 | 56     |
| D      | 155   | 61.6 | 56     |
| L      | 3     | 82.3 | 79     |

41 of the 155 draws were over within 40 moves, 15 of them within 30.

Only 3 losses, all to 2975+ opponents (first RaspFish, then Fischer_Bot, both 3k+).

There is no separate baseline: most opponents are Stockfish instances that play both
sides, so they are the control.

This didn't include re-training the net either, only the three options above. More of
a fun thing to do (and a boring one to watch). Also it never accepts draw offers: every
draw has to be forced on the board, so the move counts mean something.
(And it is funnier to waste your opponent's compute.)

#### Example A

Black tempo draw: [lichess.org/V4M3ygvW](https://lichess.org/V4M3ygvW/black)

This is an odd one: 6... Bg4 looks like a weird queen throw-away, but SF 19 at
depth 40 has it as the best move (+0.32 for Black). The white king has already been
displaced, which means no castling.

Black gets the queen back, takes a pawn in the process and forces a draw a few
moves later.

Offer material (with threat) → force White's response → gain initiative on
the next move.

```text
4... Qh4+   → 5. Kf1 (Ke2, Kd2 and g3 are legal, but worse): no more castling
6... Bg4    → queen left hanging: 7. Nxh4 Bxd1 trades queens
8... Bxc2   → White did not recapture on d1, so the bishop walks out with a pawn
14... Nc2   → White MUST move the attacked rook: 15. Rc1
15... Nd4   → 16. Re1 Nc2: repeat or concede something
18... Nc2   → third repetition, draw
```

And this is all from the very first moves of the game.

Here the three readings split. Start: Black. Defense: over by move 6, when Black took
the initiative. Ending: Black is +0.32 and is the one repeating, so a stricter rule
would ask it to play on.

I count it for Black anyway, on the start alone: behind at move 1, draw by move 18.
White earns nothing either way: it did not hold, it was let off.

#### Example B

Perpetual against a new queen: [lichess.org/qDzqxIhy](https://lichess.org/qDzqxIhy/black)

Black does not try to stop it. It walks rook, bishop and two pawns up to the white king
and lets the pawn queen.

Ignore the threat → build a cage → check forever.

```text
43... Rxg3+  → the rook gets in: 44. Kh2 Re3
46... f3+    → 46. axb6 gave White a second passed pawn; Black pushes its own
47... Bg3    → bishop and f-pawn now cover f2, h2 and g2
49... g4     → 49. d6 g4 50. d7: nothing stops the d-pawn
50... Re2    → Black lets it queen
51. d8=Q Rg2+ → White is a queen for a pawn up, with one legal move: 52. Kh1
52... Rh2+   → the rook is covered by the bishop: 53. Kg1, again the only move
55... Rg2+   → third repetition, draw
```

White ends 8 points of material ahead and cannot make a single free move.

## Conclusion

This would move Qi's asymmetric-repetition thesis from rule-space to weight-space:
the rules stay untouched, what changes is the label a drawn game gets in training.

It also asks for one extra metric, the per-color split, which costs almost nothing to
record from now on.

And even putting colors aside (and the starting side or book advantage), the trajectory
still carries how long a lead lasted and what kind of draw it was.

Today every draw is 0.5. The label should depend on who was defending, how bad its
position was and how the draw ended: the side that was behind and forced the draw gets
more than 0.5, the side that had the advantage and let it end in a repetition gets
less. Move count only compares draws of the same type. Color says who starts behind,
not who ended up defending: it matters because White starts with the advantage (and
should develop well enough for Black to never gain tempo).

The "how" is clearly up for debate, and the "why" is aimed to be mostly answered here.

The AlphaZero paper is careful about symmetry on the board: "The rules of chess and
shogi are asymmetric, and in general symmetries cannot be assumed."[^az] The reward
did not get the same care: -1 for a loss, 0 for a draw, +1 for a win, whatever the
color.

This is a fundamental issue in reinforcement learning: the agent doesn't discover what
you meant by good behavior. It discovers what you actually rewarded.[^reward]

Perhaps engines can become substantially better at converting difficult positions 
into draws without becoming stronger in conventional Elo terms.

An engine incentivized to find the shortest viable path to a satisfactory outcome.
Or inversely, are wins perfectly efficient, even agaisnt a new era of drawing.

## References

[^tb]: [Endgame tablebase](https://en.wikipedia.org/wiki/Endgame_tablebase), Wikipedia:
    seven pieces complete since 2018, eight still in progress.

[^ep]: Not a hard rule: an en passant capture is scored like winning a rook, so only
    something bigger (a mate) beats it.

[^epp]: [First-move advantage in chess](https://en.wikipedia.org/wiki/First-move_advantage_in_chess#Draw_death_and_proposed_rule_changes),
    Wikipedia, "Draw death and proposed rule changes".

[^nnue]: Klein, D. (2022). *Neural Networks for Chess*, section 4.6.1.
    [arXiv:2209.01506](https://arxiv.org/abs/2209.01506)

[^uho]: [official-stockfish/books#39](https://github.com/official-stockfish/books/pull/39),
    `UHO_Lichess_4852_v1`: "4852" is a model draw rate between 48% and 52%.

[^wdl]: `win_rate_model` in
    [`uci.cpp`](https://github.com/official-stockfish/Stockfish/blob/master/src/uci.cpp),
    fitted in [WDL_model](https://github.com/official-stockfish/WDL_model).

[^mlh]: Klein, D. (2022). *Neural Networks for Chess*, section 4.4.2.
    [arXiv:2209.01506](https://arxiv.org/abs/2209.01506)

[^sfpr]: Example PR:
    [official-stockfish/Stockfish#6706](https://github.com/official-stockfish/Stockfish/pull/6706),
    `Ptnml(0-2): 93, 4110, 10498, 4394, 105` (LL to WW).

[^fmath]: [Fishtest Mathematics](https://github.com/official-stockfish/fishtest/wiki/Fishtest-Mathematics),
    pentanomial model.

[^fma]: [First-move advantage in chess](https://en.wikipedia.org/wiki/First-move_advantage_in_chess),
    Wikipedia: recent sources put White's score at approximately 54 to 56 percent.

[^ribeiro]: Ribeiro, H.V. et al. (2013). *Move-by-Move Dynamics of the Advantage in
    Chess Matches Reveals Population-Level Learning of the Game.* PLoS ONE 8(1): e54165.
    [doi:10.1371/journal.pone.0054165](https://doi.org/10.1371/journal.pone.0054165)

[^ccrl]: [CCRL - About](https://computerchess.org.uk/4040/about.html). On 2026-12-04:
    2,505,748 games by 4,860 programs, White wins 29.0%, Black wins 19.7%.

[^az]: Silver, D., Hubert, T., Schrittwieser, J. et al. (2017). *Mastering Chess and
    Shogi by Self-Play with a General Reinforcement Learning Algorithm.*
    [arXiv:1712.01815](https://arxiv.org/abs/1712.01815). Match numbers from
    Table 2. The "asymmetric" sentence is about board symmetries, not colors. The
    game outcome z is "−1 for a loss, 0 for a draw, and +1 for a win".

[^ahead]: CCRL 40/15 commented PGNs, 2025-12 to 2026-11, games with an average Elo of
    3500 or more. Per move, the mean of both engines' own evals; "ahead" is anything
    above 0.00. White is ahead at book exit in 86% of games (median +0.33) and stays
    ahead for a median of 22 moves. CCRL has no single book ("Any generic", at most 12
    moves per side) and the PGNs do not name it: 65% of these games leave book after 8
    moves per side, 14% after 12, and 87% are part of a color-reversed pair. The 14%
    whose line is in Stockfish's `8moves_v3` give 30.6, 9.1 and 11.6 of 51.3.

[^reward]: Amodei, D., Olah, C., Steinhardt, J., Christiano, P., Schulman, J. & Mané, D.
    (2016). *Concrete Problems in AI Safety.*
    [arXiv:1606.06565](https://arxiv.org/abs/1606.06565), on reward hacking. The
    textbook version is Sutton, R.S. & Barto, A.G. (2018). *Reinforcement Learning: An
    Introduction*, 2nd ed., section 3.2, "Goals and Rewards".

[^brams]: Reported in Brams, S.J. & Ismail, M.S. (2021). *Fairer Chess: A Reversal of
    Two Opening Moves in Chess Creates Balance Between White and Black.*
    [arXiv:2108.02547](https://arxiv.org/abs/2108.02547)

[^c960]: Barthelemy, M. (2025). *Not all Chess960 positions are equally complex.*
    [arXiv:2512.14319](https://arxiv.org/abs/2512.14319). Stockfish 17.1, depth 30.
