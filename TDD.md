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
