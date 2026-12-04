# Website UX audit and simpler design (4 Dec 2026)

Status: committed and deployed 4 Dec 2026 on Gary's go-ahead. 陪你读书 stays closed to the public (switch off in Vercel).

Gary's three rules: **learnable** (easy to use), **consistent** (a button is always in the same place), **direct** (a button takes you to the right place).

## What the research says

| Finding | Used for | Source |
|---|---|---|
| Visible menus get used more than hidden ones; a few options fit well in a visible tab bar, more than 5 get hard to fit | A bottom bar with 5 places on phones, no hamburger menu | [NN/g, hidden menus study](https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/), [NN/g, mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/) |
| Repeated navigation should stay in the same order on every page | One shared menu list | [W3C, Consistent Navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) |
| Show where the user is; follow conventions; let people recognise instead of remember; keep a clear way out | Highlighted tab, "← back" always top left | [NN/g, 10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) |
| People choose a link by its label; vague labels are weak, labels should say where they go | "Open Shop", "← Say hi", "Log in to buy" | [NN/g, information scent](https://www.nngroup.com/articles/information-scent/) |
| One main (filled) button per screen is common design-system guidance | One filled button in the homepage top section | [Visa](https://design.visa.com/components/button/usage/), [eBay](https://playbook.ebay.com/design-system/components/button) |
| Tap targets at least 24x24 px; about 44 px for important controls | 64 px tall bottom tabs, taller footer links | [W3C, Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |

These are expert guidelines and one older study (2016), not tests with Gary's students. The best check is watching 3 to 5 students use the new version.

## What was confusing, and what changed

| Where | Before | After |
|---|---|---|
| Menu on phones | A row that scrolls sideways; "Say hi" was cut off at the screen edge | Bottom bar: Speaking, Essay, Shop, Free notes, Say hi. Current place is highlighted |
| Top right | Logged in: Admin, My orders and Sign out crowded together | One account button (Log in or My orders; Admin for Gary). Sign out is at the bottom of My orders |
| Log in | After logging in, students often landed somewhere else (from a product page, Speaking, Essay) | They come back to the page they were on, even after a wrong password |
| Homepage | 6 large cards, two of them going to Shop; the page jumped while the headline typed | "What do you want to do?" with 4 cards, one per job. Headline no longer jumps |
| Start here | The same places listed again (3 buttons, 6 cards, 4 more cards) | The same 4 cards as the homepage, how to use Speaking, best sellers |
| Shop | Notes and AI packs mixed together, a big help box plus a paragraph with 3 links, one product per phone screen, labels saying "OTHER" | Three groups (Notes, Speaking attempts, Essay marking), two help buttons, two products per row |
| Product page | Phone users scrolled past a long description to find payment; no way back at the top | "Buy now" button under the title, "← Shop" top left |
| Speaking | "Before you start" notice on every visit; back button on the right | Notice shown once per device ("How marking works" opens it again); "← All themes" top left; bottom bar hidden while recording |
| Back buttons | Only on some pages | Top left, named after where they go, on the help pages and Say hi pages |
| Names | "Free resources" in the menu, other wording elsewhere | "Free notes" in the menu, page title and main buttons |
| Footer | 9 links in one line | Three groups: Study, Buy, Gary |
| Exam banner | "SPM written papers is on now" | "are on now" |

## Admin home (4 Dec 2026, deployed on Gary's go-ahead)
Gary: "change my admin page better so that i won't feel so messy". 19 equal cards became: "Waiting for you" (only things with a count, now including 陪你读书 groups and inbox), then short lists (Shop, Messages, AI marking, 陪你读书), test buttons folded under "System checks", the unbuilt "Ask Gary" card removed. The question count now leaves out cleared questions, like the inbox does.

## 陪你读书 content review page (5 Dec 2026, deployed on Gary's go-ahead)
It still showed the old hand-written week 1 prototype. It now shows what students really get: Form 4 or 5, English or Malay, all 44 weeks, days 1 to 7. The task card is the student's own component (with before / after hand-in), so it looks the same; nothing is sent from the preview. Right / wrong marks are in one list below the card, with a list of everything marked wrong. Form 5 marks are saved separately (item prefix "f5:").

## Not done / to check
- Logged-in screens (Speaking recording, My orders, sign out, checkout) were type-checked and built but **not clicked through**, because that needs an account. Please try them while logged in.
- The 8 screenshots in How to buy still show the old menu.
- The homepage no longer shows the "2 / 100" result card (the number was typed by hand and out of date); there is a "Tell me your result" line instead.
- Not redesigned: essay marking screens, the pages inside admin (the admin home was, section above). 陪你读书 was redesigned afterwards (section below).
- Some pages elsewhere may still say "free resources".

## 陪你读书 (4 Dec 2026)

| Where | Before | After |
|---|---|---|
| Phone menu | Hidden behind a round ☰ button | Bottom bar: 今天, 日历, 能力, 徽章, 我的 |
| Sign out / website / admin | Mixed into the study menu | Bottom of 我的 (sidebar bottom on laptop) |
| Today | Arrows, three boxes, two rows of buttons before the task | Date and streak, week strip, BM/BI switch, then the task; language is one small button |
| Calendar | Long legend and group text above the months | "做今天的任务" button first; legend folded |
| 我的 (was 设置) | Progress and results at the bottom | Progress, results, starting essays, exam dates first, with back links |
| Join | Leader and friend forms together | Choose which one you are, then one form |
| First-time setup | Results, essays, then state and Form | State and Form, results, essays, shown as step 1 to 3 |
| Finding it when open | No public link | Card on home, Start here and Shop, only when PROGRAMME_OPEN=true |

Local preview switch: `.env.development.local` (ignored by git). Delete it to close the programme on localhost. Vercel keeps the switch off.

Join page now shows the Touch 'n Go QR and the amount before the receipt upload (4 Dec 2026).


### Gary's check, same day (localhost only)
- Instructions stay on the page after hand-in; after it: my answer, feedback, "Model answer" (no tabs).
- Writing days 3, 4, 5, 7: one task card (what to do, question and question analysis, how to write, words), then the answer box. Day 5 now shows the question too.
- Week strip and day names use 1 to 7.
- Achievement wall: sticky notes drag; edit, bring to front and remove are icons on the wall.
- 我的: four icon tiles on top. Bottom bar on every screen size (sidebar removed).

- Website menu: students with an approved 陪你读书 place (and the admin) get a 陪你读书 button first in the menu. Nobody sees it while the programme switch is off.
