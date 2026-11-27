# Milestone test log

The initial prototype was moved out of the checkout before rebuilding. Each row records one newly introduced test, its observed failure, and the result after its implementation.

| Behavior | Red | Green |
|---|---|---|
| Two-player deal | Missing deal function | 1/1 |
| Four-player deal and opening books | 24 cards left instead of 32 | 2/2 |
| Transfer, book and repeat | Missing ask function | 3/3 |
| Fish and lucky draw | Drawn rank absent | 4/4 |
| Illegal moves are atomic | Missing expected exception | 5/5 |
| Four-player completion and card conservation | Empty active hand in seeded simulation | 6/6 |
| Host creation | Vitest browser timed out finding the name field | Host visible at room URL |
| Guest join and reload | Guest could not find join field | Both browsers updated, cookie restored seat |
| Lobby controls | RTL could not find Game label | 7 unit/component tests passed |
| Four private deals | Browser could not select Game | Four separate socket projections passed exact field checks |
| Full game, reload, replay | No Opponent selector | All 13 books and fresh same-room deal |
| React Compiler | Vite lobby output lacked memo cache sentinel | Compiler output contained sentinel |
| Copy invite | Missing copy button | Clipboard held clean room URL |
| Mobile layout | Create button measured 21 px high | At least 44 px at 320 px width |
| Socket reconnect | No disconnected status | Offline/online restored the exact snapshot without reload |
| Public ask result | No announcement appeared in fourth browser | Other seats saw the result |
| Invite-only observer | Control attempt returned generic rejection | Explicit join-first response, no private data |

The six rules cycles initially ran with Node's test runner before the Vitest clarification arrived. The same tests now run under Vitest. All browser cycles above used Vitest, Playwright Chromium and Cloudflare's Vite plugin running workerd; the component test used React Testing Library.

## Room-scoped Zustand store

One new Vitest test ran at a time. The first rendered two independent React subscribers with React Testing Library.

| Behavior | Observed red | Observed green |
|---|---|---|
| Private snapshots reach only their room | Store factory unimplemented | 1/1 |
| Disconnect keeps the last hand and affects only its room | Connected flag was undefined | 2/2 |
| Room errors clear on the next snapshot | Missing reportError action | 3/3 |
| A reconnect that requires joining releases the old hand | Missing requireJoin action | 4/4 |

## Room boundaries and lazy routing

| Behavior | Observed red | Observed green |
|---|---|---|
| Existing room selection survives the game ID migration | Stored room decoder was missing | Legacy `selected: true` read as Go Fish with the same members and revision |
| Game selection travels through the room protocol | The select frame had no game ID | The select frame carried Go Fish and the lobby snapshot restored it after reload |
| The room route loads on navigation | The home-to-room flow never requested a separate route module | The room route module was first requested on navigation |

## Four in a Row

| Behavior | Observed red | Observed green |
|---|---|---|
| Gravity and turn ownership | Rules module missing | Column stacks from the bottom and rejects the other seat |
| Winning line | Result undefined | Four adjacent pieces win and further drops fail |
| Draw | Result undefined after 42 drops | Full board reports a draw |
| Lobby seat count | Selection emitted no action | Host can select and start with exactly two seats |
| Board controls | Component missing | Active seat can drop and winner disables controls |
| Worker and browser play | Selection never enabled Start round | Two independent seats finish, reload, and replay |

## Hearts

| Behavior | Observed red | Observed green |
|---|---|---|
| Deal and left pass | No rules module | 52 unique cards and atomic exchange |
| Opening lead and legal follow | No legal-card function | Two of clubs opens and following suit is enforced |
| Trick resolution and moon scoring | Original score remained after last card | Trick resolves and opponents receive 26 |
| Four-seat lobby | No seat count for guests | Count visible, start gated until four |
| Pass and play controls | No Hearts component | Three-card pass and legal play controls |
| Worker and browser play | Selection never enabled Start round | Four independent seats complete all tricks, recover a hand after reload, and replay |

## Spades

| Behavior | Observed red | Observed green |
|---|---|---|
| Deal and bidding order | No rules module | Four hands, ordered legal bids and opposite-seat contracts |
| Trick play | No legal-card function | Enforced following suit, trump and winner lead |
| Final partnership scoring | No scoring function | Contracts, overtricks, successful and failed nil score correctly |
| Four-seat lobby | Selection emitted no action | Host can select Spades and sees four-seat requirement |
| Bid and score controls | No Spades component | Active seat bids and both teams see final scores |
| Worker and browser play | Selection never enabled Start round | Four independent seats bid, finish, recover a private hand, and replay |
| Oversized lobby | Two-seat option had no seat limit label | Three-seat lobby explains the two-seat limit and disables the option |
| Home entry | Home copy advertised only Go Fish | Real home route introduces game selection |

## Pip Rally

| Behavior | Observed red | Observed green |
|---|---|---|
| Active-seat rolls and holds | No rules module | Five dice, held positions survive, and fourth rolls are rejected |
| Category scoring | No score-preview function | Set, run, face, and open scores match known dice |
| Score locking and completion | No score function | Categories including zero lock, turns rotate, and full cards end play |
| Bonuses and totals | No totals function | Repeat bonus and the 63-point face threshold update totals |
| React roll controls | No round component | Only the active seat can select and reroll |
| React scorecard | No score button | Open category shows its preview, occupied category stays locked, winner shows |
| Worker and browser play | Lobby had no Pip Rally option | Two browsers score all 13 categories, recover dice after reload, and replay |

## Hong Kong Mahjong

| Behavior | Observed red | Observed green |
|---|---|---|
| Tile deal and private projection | No hand module | 136 tiles, dealer opens with 14, only one concealed rack projected |
| Discard and wall draw | No discard function | Next seat draws; a depleted wall ends the hand |
| Shape recognition | No shape module | Standard, open, and Thirteen Orphans structures |
| Zero-fan eligibility and ordinary scoring | No scoring module | A valid zero-fan hand can win and honors compound |
| Limit scoring | Thirteen Orphans returned no score | Limit patterns reach 10 fan |
| Hand payments | No settlement function | Discard, self-draw, and liability payments balance |
| Chow and pung priority | No offer created | A later pung beats chow with concealed racks private |
| Competing wins | Winning offer rejected | Closest win takes priority over melds and settles zero fan |
| Self-drawn win | No self-draw control in view | Correct seat wins and all opponents pay |
| Called and concealed kongs | No kong projection | Both take replacement tiles from the tail |
| Promoted kong robbery | Added kong unavailable | Winning claim interrupts promotion before the replacement |
| Fourth meld liability | Three seats were charged | The liable seat pays the whole self-draw |
| Third dragon liability | Liability remained empty | The third dragon supplier becomes liable |
| Dealer and score continuity | No table totals in view | Replay retains points and rotates dealer and prevailing wind |
| React rack | No Mahjong component | Current seat can discard its tile |
| React claims | No chow control | Eligible seat can claim or pass during the offer |
| React win and kong | No self-draw control | Available wins and kongs dispatch the correct action |
| React settlement | Continued showing the turn | Winner, public tiles, fan, and points shown |
| Worker and browser play | Lobby lacked Mahjong | Four independent browsers complete a hand, recover a rack after reload, and replay |
| Immediate post-claim discard | Claimed sequence could be shifted | Only tiles outside the just-claimed set and its swap are playable |

## Texas Hold’em

| Behavior | Observed red | Observed green |
|---|---|---|
| Best five-card ranking | No rank module | Correct ace-low, straight-flush, full-house and kicker comparison |
| Side and split pots | No pot module | Contributions cap eligibility, ties split, and odd chips follow seat order |
| Blinds and private deal | No hand module | Four seats post blinds and receive only their own cards |
| Betting streets and showdown | No action function | Legal betting advances streets and folded cards stay concealed |
| Short all-in and side pots | Short raise was rejected | A short all-in does not reopen raising and all-in contributions settle separately |
| Replay | No replay function | Stacks carry into the next deal and the button skips empty seats |
| React betting | No round component | Only the active seat can call or raise |
| React showdown | No showdown display | Pot awards and live cards are visible, folded cards stay hidden |
| Worker and browser play | Lobby lacked Hold’em | Four browsers finish, replay, and settle an all-in side pot |

## Nerts

| Behavior | Observed red | Observed green |
|---|---|---|
| Independent deals and privacy | No hand module | Each seat receives a separate 52-card deck and its own layout |
| Stock and waste cycle | No stock action | Draw three and recycle the waste in order |
| Work piles | No movement action | Descending alternating runs move atomically |
| Shared foundations | Ace move was rejected | First eligible move wins and a competing card stays put |
| Scoring and replay | No end-of-hand call | Ownership and penalties score, totals carry to 100 |
| Stuck table | No vote action | Unanimous vote rotates stock or scores a block |
| Simultaneous play | No per-seat command | Different seats can act together, duplicate actions are stale |
| React play | No component | Selecting a visible card enables its legal foundation move |
| React result | No Nerts call button | Empty pile unlocks the call, points and winner show |
| React blocked hand | No vote controls | Table displays vote counts and sends the selected vote |
| Worker and browser play | Lobby lacked Nerts | Four browsers act simultaneously, score a completed hand, recover their layout, and replay |

## BS

| Behavior | Observed red | Observed green |
|---|---|---|
| Private deal and declaration | No hand module | Four hands, no private played cards revealed |
| Opponent passes | No response action | Three separate passes advance the rank and seat |
| Challenge | Challenge was rejected | Latest play is shown and the correct seat takes the pile |
| Final declaration | Empty hand never won | Only resolved pass or truthful challenge lets the last play win |
| React declaration | No component | Active seat selects up to four and sends the fixed-rank play |
| React challenge | No challenge button | Eligible seat can challenge and see the result |
| Worker and browser play | Lobby lacked BS | Four browsers challenge, restore a private hand, reach a final pass, and replay |

## Spymaster

| Behavior | Observed red | Observed green |
|---|---|---|
| Fixed grid and private key | No rules module | Both leads see identical key, guessers see words alone |
| Clue validation | No clue action | Current lead submits one word and a whole number |
| Guessing and turn changes | No guess action | Card reveals in place, non-team guesses end the turn |
| Win and kill card | No result after clearing a team | Clearing the team wins; kill card immediately loses |
| Color customization | No color view | Host can select distinct palettes without changing the key |
| React grid and clue | No component | Leads and guessers see the appropriate controls and labels |
| React customization and result | No team color control | Host color choice and kill-card result are accessible |
| Worker and browser play | Lobby lacked Spymaster | Four browsers preserve key privacy, clear a team, and replay to a kill-card loss |

## Euchre

| Behavior | Observed red | Observed green |
|---|---|---|
| Deal and private view | No hand module | Five private cards per seat and a public turn-up |
| Order up | No trump action | Dealer picks up and discards privately |
| Second-round bidding | No pass action | Different suits offered and dealer cannot pass twice |
| Bowers and follow suit | No play action | Left bower follows trump and right bower wins |
| Lone hand and match scoring | No result on fifth trick | Partner sits out, lone march earns four, replay resets at 10 |
| React bidding | No component | Active bidder can order up and go alone |
| React discard and play | No discard control | Dealer can discard; only legal plays are enabled |
| React score display | Showed a bidding prompt after completion | Both teams see totals and match winner |
| Worker and browser play | Lobby lacked Euchre | Four browsers retain private hands, finish a match, and start a new one |

## Contract Bridge

| Behavior | Observed red | Observed green |
|---|---|---|
| Made contracts and premiums | No scoring module | Contract, overtrick, double and slam points score correctly |
| Undertricks | Losing contract earned negative overtricks | Defenders receive the vulnerability and doubling penalty |
| Rubber ledger | No score recording | 100 below wins a game and the second game settles the rubber |
| Deal and privacy | No hand module | Dealer opens and all four hands are private |
| Contract auction | No call action | Ascending bids, doubles, redoubles, and first declarer |
| Passed out | Four passes left the hand active | No points change and next dealer rotates |
| Dummy and legal plays | No play action | Opening lead reveals dummy and only declarer controls it |
| Final trick and replay | No result after 13 tricks | Scores settle and a new rubber resets the ledger |
| React auction | No component | Only current bidder has auction controls |
| React dummy | No dummy rack | Public rack shows after the opening lead, with legal declarer controls |
| React scoring | Continued showing the active turn | Contract outcome and full ledger are visible |
| Worker and browser play | Lobby lacked Contract Bridge | Four browsers bid, expose dummy, finish all 13 tricks, and replay |
