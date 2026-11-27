# Teeny Arcade

An account-free multiplayer arcade. Create a room, copy the invite, and share it with friends. The host chooses a game and starts the round when enough seats are filled. Play again in the same room.

## Run locally

Install mise; mise.toml pins Node and pnpm. From the repository root:

```sh
mise trust
mise install
eval "$(mise activate bash)"
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:8787. Vite with Cloudflare’s plugin runs the Worker, static assets, WebSockets and SQLite-backed room objects locally. Local state lives under .wrangler/state. Vite refreshes the browser after client changes.

```sh
pnpm check
pnpm test
pnpm exec playwright install --with-deps chromium
pnpm e2e
pnpm build
pnpm exec wrangler deploy --dry-run
```

Browser tests start a separate Vite/workerd server on port 8791. Set CHROMIUM_PATH to an installed Chromium executable to use it instead of the Playwright download.

## Deploy manually with GitHub Actions

1. In Cloudflare, select the intended account. In Workers & Pages, copy **Account ID** from Account Details. Configure the account's workers.dev subdomain if this is its first Worker.
2. Open **Account API tokens → Create Token → Permission policies → Edit Cloudflare Workers**. Restrict Account Resources to the deployment account. This app uses workers.dev and SQLite Durable Objects and has no zone route. Review the permissions and create the token. [Cloudflare’s Wrangler authentication guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
3. In this repository open **Settings → Secrets and variables → Actions**. Under **Secrets**, create repository secret `CLOUDFLARE_API_TOKEN`. Under **Variables**, create repository variable `CLOUDFLARE_ACCOUNT_ID`. The deployment workflow reads those exact locations.
4. Open **Actions → Deploy to Cloudflare → Run workflow**, choose **main** as the revision, and confirm **Run workflow**. The deploy step prints the Worker URL. With an authenticated GitHub CLI, the equivalent is `gh workflow run deploy.yml --repo samwightt/teeny-arcade --ref main`.
5. GitHub requires deploy.yml to exist on the repository's **default branch** for manual dispatch. The first push made feature/go-fish the default and included this workflow. Selecting main in the run dialog deploys the reviewed main revision. If moving to a different default branch later, include .github/workflows/deploy.yml there. [GitHub workflow dispatch reference](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onworkflow_dispatch)

Pushes and pull requests run CI. Only a manual dispatch runs the deployment workflow. The Worker name is teeny-arcade. Wrangler applies the v1 SQLite Durable Object migration on the first deployment.

## Deploy manually from your computer

From the revision you intend to release, run `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm test`, and `pnpm build`. Preview packaging with `pnpm exec wrangler deploy --dry-run`. When ready to publish, run `pnpm exec wrangler login`, confirm the target account with `pnpm exec wrangler whoami`, then run `pnpm run deploy`. For a non-interactive shell Wrangler also accepts CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment.

## Play

### Go Fish

Two players receive seven cards each. Three or four receive five. Ask one opponent for a rank you hold. Take every match and ask again, or fish one card from the pond. Drawing the requested rank gives you another turn. A set of four becomes a book immediately. On an empty-hand turn, draw one card if available. Skip empty seats when the pond runs out. If a player has nobody to ask, the next seat draws a card if available. The round ends with all 13 books collected. Highest book count wins, including shared wins.

The invite identifies a room. A separate, room-specific HttpOnly cookie reclaims a browser’s seat for up to 30 days. Clearing cookies loses that seat. A disconnected player can return to take their turn. The Durable Object persists the table and validates the revision, sender, target, and rank before committing a move. Each connected seat receives its own hand, public counts and books. React holds the latest snapshot and the current form selections.

To exercise the packaged build locally, run `pnpm build` followed by `pnpm exec wrangler dev --local --config dist/teeny_arcade/wrangler.json --port 8793`. Open http://localhost:8793. To repeat the four-seat completion test against that server, run `TEST_BASE_URL=http://127.0.0.1:8793 pnpm e2e -t "play a complete"` in another shell.

### Four in a Row

Two players alternate dropping a piece into one of seven columns on a six-row
board. Four adjacent pieces horizontally, vertically, or diagonally win. A
full board without a winner is a draw. The host opens each round.

### Hearts

Four players play one 13-trick deal per round. Everyone passes three cards
left at the start. The two of clubs opens play. Follow the led suit when
possible. On the first trick, discard a non-point card if you can. A heart
can lead after hearts have been discarded or when the lead player's hand is
all hearts. Hearts cost one point each and the queen of spades costs 13.
Taking all 26 points gives each opponent 26 instead. The lowest score wins,
with ties shared.

### Spades

Four players form two partnerships across the table and play one 13-trick
deal per round. The host bids first and leads the opening trick. Bids are
public, and partners add their bids to form their contract. Follow the led
suit when possible. Spades trump other suits and can lead after a spade is
played or when the lead player's hand contains only spades.

A team making its contract earns ten points per bid trick and one per
overtrick. A team falling short loses ten points per bid trick. A nil bid
earns 100 points if the bidder takes zero tricks or loses 100 otherwise.
Tricks taken by a nil bidder do not count toward the partnership contract.
Bags do not carry between deals. The higher-scoring team wins, with ties
shared.

### Pip Rally

Two to four players each fill a 13-category scorecard. The host goes first.
On your turn, roll five dice. Select any dice you want to keep, then roll
the rest. You may score after any roll, with at most three rolls per turn.
Choose one empty category, even if it earns zero. The highest total wins.
Players with the same highest total share the win.

- Ones through sixes add up dice showing that face. A face subtotal of 63
  or more adds 35 points.
- Three or four of a kind scores the sum of all five dice when at least
  that many match. A full house scores 25 for exactly a trio and a pair.
- Runs of four or five consecutive faces earn 30 or 40, respectively.
- Five matching dice earn 50 in the Five of a kind category. If you already
  scored 50 there, any later turn scored with five matching dice adds 100
  bonus points. The chosen category still uses its usual scoring rule.
- Open total adds all five dice.

### Hong Kong Mahjong

This four-seat table uses Hong Kong Old Style Mahjong with a **zero-fan
minimum**. Four sets and a pair, or Thirteen Orphans, can win even if no
fan pattern applies. The 136-tile set uses three numbered suits, winds,
and dragons. This table plays without the optional flowers and seasons.

East opens with 14 tiles. Other seats start with 13. Draws come from
the head of the wall, and kong replacements come from the tail. After
a discard, the next seat can claim a chow. Any other seat can claim an
eligible pung, kong, or win. A win takes priority over a pung or kong,
which takes priority over a chow. For equally ranked claims, the closest
seat after the discarder wins the claim. The table waits for eligible
seats to respond. The next discard cannot swap the tile just used for
a chow or pung. An added kong can be robbed for a win, and Thirteen
Orphans can also rob a concealed kong. The hand ends in a draw when
the next draw would require a tile from an empty wall.

Fan follow the Hong Kong Mahjong Association's patterns and 10-fan cap,
including matching winds and dragons, flushes, all chows or pungs,
self-draw, kong-related wins, and limit hands. A discard win is paid by
the discarder. For a self-draw, all three opponents pay unless one seat
has liability from supplying the fourth meld or third dragon set.
The base-point scale at 0–10 fan is 1, 2, 4, 8, 16, 24, 32, 48, 64, 96,
and 128. A discard win earns four times the base value. A self-draw
earns twice the base from each opponent. The 0–2 entries extend the
association's table for this room's zero-fan minimum.

The host starts as East. A dealer win or wall draw retains the dealer.
After another seat wins, East moves one place. The prevailing wind
advances after four dealer changes. The next hand in the same room
carries table points forward. The digital table handles the shuffle,
dealing, and legal actions, so it uses neither physical wall-cutting
procedures nor tournament penalties. Claim response order uses seats
instead of adjudicating near-simultaneous spoken calls.

[Hong Kong Mahjong Association rules](https://www.hkmahjong.org/rules?lang=en)

### Texas Hold’em

Four seats play no-limit Hold’em with free table chips. Each starts
with 100 chips, and the blinds are 1 and 2. The two hole cards are private
until showdown. The highest five-card hand made from any combination of
hole cards and the five shared cards wins, or the last player left after
everyone else folds wins without showing their cards.

The bet field is the total you are putting in on the current street.
A full raise must match the previous full bet or raise increment.
An all-in can be smaller. An already-acted seat can raise again only
after facing at least one full increment, including cumulative short
all-ins. Each side pot is awarded separately. Equal hands split the
pot, with odd chips going clockwise from the dealer button. Uncalled
chips return to the bettor.

Replay keeps the stacks and moves the button clockwise past empty
seats. A seat with zero chips sits out until fewer than two funded
seats remain, at which point the next hand starts with fresh play
stacks. The game uses no antes or escalating blinds.

[Poker Tournament Directors Association rules](https://www.pokertda.com/view-poker-tda-rules/)

### Nerts

Four players race at the same time with a separate 52-card deck each.
Each seat has a 13-card Nerts pile, four work piles, and a stock turned
three cards at a time. The Nerts and waste piles expose only their top
cards; all cards in your work piles are selectable. Select your card,
then select a legal destination.

Start a shared foundation with any ace and build in suit up to king.
Build your own work piles downward in alternating colors. You can move
a run between work piles, and an empty work pile accepts any eligible
card or run. In the digital table, the first accepted foundation move
takes the spot. A competing card stays in its original pile.

Empty your Nerts pile to unlock the call that ends the hand. If all four
agree they are stuck, they can rotate the stocks or score the blocked
hand. Each card you put on a foundation earns one point. Each card
remaining in your Nerts pile costs two. Totals carry across hands until
someone reaches 100. The highest total at that point wins, with ties
shared. The next deal after a match win starts fresh totals.

[Bicycle’s Nerts rules](https://bicyclecards.com/how-to-play/nerts)

### BS

Four players start with 13 private cards each. The host goes first.
Play one to four cards face down and declare the rank shown for the
turn. The rank order runs from aces to kings and then starts over.
Any cards in your hand can be used for the declaration.

Each opponent can pass or challenge. A challenge reveals only the
cards in the latest play. If any card differs from the declared rank,
the declarer takes the entire pile. If all match, the challenger takes
it. The first challenge accepted by the server resolves the play.
If all three opponents pass, the cards stay in the pile. Play moves
to the next seat and rank after either outcome.

An empty hand wins once its final declaration survives the response
window. If a challenge catches a bluff on that play, the game continues.

[Bicycle’s I Doubt It rules](https://bicyclecards.com/how-to-play/i-doubt-it)

### Spymaster

Four players form two teams. The first two seats are the leads, paired
with the third and fourth seats respectively. Both leads see the entire
key. Guessers see the words and the identities of cards already revealed.
The grid stays in place for the round. Team 1 starts with nine cards,
Team 2 has eight, seven are neutral, and one ends the game immediately.

On your turn, the lead enters one word and a number from one to nine.
Use a clue that is different from the words on the grid. The guesser
reveals one card at a time. After a correct guess, they may stop or
continue up to the clue number plus one. A neutral card or an opposing
team's card ends the turn.

The first team to have all its cards revealed wins, including any the
opponent uncovered. The team that reveals the kill card loses. Yellow
and green are the starting colors, and the host can choose two distinct
colors from the palette. The numbered team labels stay the same. A
replay deals a fresh key and retains the chosen colors.

### Euchre

Four players sit across from their partners. Each hand uses the 24
cards from nine through ace, five to each seat. The dealer turns up
one card. Starting to the dealer's left, players may order up its
suit or pass. If someone orders it up, the dealer takes the card and
discards one privately. After four passes, players can name any of
the other three suits. This table uses stick the dealer, so the
dealer must choose a suit if everyone else passes again.

The jack of trump ranks first. The jack of the other suit of the
same color ranks second and counts as trump for following suit.
Follow the suit led when possible. The highest trump wins the trick,
or the highest card of the suit led if nobody played trump. The
winner leads next. A player who calls trump may go alone, in which
case their partner sits out that hand.

Makers earn one point for three or four tricks, two for all five,
or four for all five alone. Defenders earn two if the makers take
fewer than three. After each hand, the deal rotates. The first team
to 10 wins the match, and the next hand starts a fresh match.

[Bicycle’s Euchre rules](https://bicyclecards.com/how-to-play/euchre)

### Contract Bridge

Four players play rubber bridge in opposite-seat partnerships. Each
seat receives 13 cards. The dealer calls first. A bid names one to
seven tricks above six and a trump suit or no trump. Bids must increase
in level or strain, in the order clubs, diamonds, hearts, spades,
no trump. The opponents can double a standing bid. The bidding side
can redouble it. A new bid replaces any double or redouble.

Three passes after a contract call close the auction. The first player
on the declaring side to bid the final strain is declarer. The seat
to declarer's left makes the opening lead, then declarer's partner
lays down dummy and declarer plays both hands. Follow suit when
possible. Highest trump wins, or highest of the led suit without
trump. The winner leads next. Four opening passes score nothing and
the next deal moves clockwise.

Made contract tricks go below the line. Minor suits score 20 per bid
trick, majors 30, and no trump scores 40 for the first and 30 for each
additional bid trick. Doubled and redoubled contract points multiply
by two and four. Overtricks, undertrick penalties, slam bonuses and
doubled-contract premiums go above the line. A game takes 100 below
the line. It clears both partial scores and makes its winners
vulnerable. The second game for one side ends the rubber and gives
that side 700 bonus points for a sweep or 500 otherwise. The highest
overall total wins. The next hand starts a fresh rubber after it ends.
This table plays all 13 tricks and uses the common option to omit
honor bonuses.

[American Contract Bridge League scoring and play](https://acbl.org/learn/)

## In-game screenshots

These are player views taken during live local multiplayer rounds.

### Go Fish

![Go Fish mid-round with a private hand, opponent card counts, and the controls for asking for a rank](docs/screenshots/go-fish.png)

### Four in a Row

![Four in a Row with both players' pieces already on the board and a move available](docs/screenshots/four-in-a-row.png)

### Hearts

![Hearts during trick play with points, recent plays, and the active seat's hand](docs/screenshots/hearts.png)

### Spades

![Spades after bidding, with partnerships, the current trick, and the active seat's hand](docs/screenshots/spades.png)

### Pip Rally

![Pip Rally with one die held, two rolls used, and scores and previews on the table](docs/screenshots/pip-rally.png)

### Hong Kong Mahjong

![Hong Kong Mahjong with one private rack, public discards, and the remaining wall count](docs/screenshots/hong-kong-mahjong.png)

### Texas Hold’em

![Texas Hold’em with the flop dealt, an active bet, and the current player's hole cards](docs/screenshots/texas-holdem.png)

### Nerts

![Nerts during simultaneous play, showing shared foundations beside one player's personal layout](docs/screenshots/nerts.png)

### BS

![BS with a face-down declaration awaiting a pass or challenge from an opponent](docs/screenshots/bs.png)

### Spymaster

![Spymaster from a team lead's view, with a clue in progress and the private key visible](docs/screenshots/spymaster.png)

### Euchre

![Euchre during a trick with the trump suit, partnership totals, and the active player's hand](docs/screenshots/euchre.png)

### Contract Bridge

![Contract Bridge during a trick with the auction, exposed dummy, and the declarer's available cards](docs/screenshots/contract-bridge.png)
