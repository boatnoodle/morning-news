# Memory watch, one story in every issue

Used by step 3 of "Every morning" in UPDATE.md from the issue of 2027-01-03. The question it follows: is the memory boom a longer cycle than earlier ones because of AI, or a normal cycle near its top? Each story says whether the news since the last issue supports the long view, weakens it, or changes nothing, and gives the other side too.

## Form

- File `NN-memory-watch.md`, so the address is `#s-YYYY-MM-DD-memory-watch`. Category `stocks`, tags start with `Memory`, `tickers` only for US listed companies in the story (MU, SNDK).
- Title: `วัฏจักรหน่วยความจำ: ` and then the day's point.
- First paragraph: what happened, then one of `หนุนมุมมองรอบยาว`, `สวนมุมมองรอบยาว`, `ยังไม่เปลี่ยนภาพ`, with the reason in a sentence. This reads the news. It never says to buy, sell or hold, and gives no price target of its own.
- After `<!--more-->`: the strongest point on the other side, the figure that moved with its old and new value and both dates, and the next event to watch.
- Nothing new since the last issue: two or three lines that say so, the latest price reading with its date, and the next event. An old figure is always told as old. Markets and price pages rest on weekends and holidays: say the date of the last reading.
- A day when memory is a big story gets one story, this one, not two. Link back to earlier ones instead of explaining again.
- Companies: Micron, SK hynix and Samsung. SanDisk, Kioxia and CXMT when they matter.

## Where to look

| What | Pages |
|---|---|
| Spot prices | https://www.trendforce.com/price/dram/dram_spot , https://www.trendforce.com/price/flash/flash_spot |
| Contract prices and forecasts | https://www.trendforce.com/presscenter/news |
| Supply, fabs, equipment orders | https://www.trendforce.com/news/ (often retells Korean press: write "มีรายงานว่า" and look for the original) |
| SK hynix | https://news.skhynix.com/ |
| Samsung | https://news.samsungsemiconductor.com/global/ , https://news.samsung.com/global/ |
| Micron | its investor news page did not open with the fetch tool on 2 January 2027: find the release or prepared remarks by search |
| Demand | capital spending in the results of Microsoft, Alphabet, Amazon and Meta; AI server, PC and phone forecasts |
| Valuation | a dated article or data page, always with the share price, the date and whose estimate it uses |

Read price pages in the browser, or check the "last update" line: the fetch tool can return an older copy.

## Known so far

Update a line when its figure changes, in the same commit as the issue, so the next run can tell new from old. Checked at the source on 2 January 2027.

| Figure | Value | Date and source |
|---|---|---|
| DRAM spot, DDR5 16Gb | 47.729 average, down 1.38% in the session | 31 Dec 2026, TrendForce |
| NAND wafer spot, 512Gb TLC | 9.236 average, down 1.48% | 21 Dec 2026, TrendForce |
| Spot against contract | spot keeps falling and is generally below contract | late Dec 2026, TrendForce |
| Contract forecast, first quarter 2027 | conventional DRAM up 3 to 8% (10 to 15% the quarter before); NAND down 3 to 8% | 29 Dec 2026, TrendForce. Told in the issue of 30 Dec |
| AI server growth forecast, 2027 | 28 to 29%, cut; the page gives no earlier figure | 23 Dec 2026, TrendForce |
| Micron long-term agreements | 29, from 26 in September; about $172B still to deliver, counted at minimum prices; $41B in commitments, mostly cash deposits | 17 Dec 2026, prepared remarks |
| Micron volume committed | about 80% of fiscal 2027, about half of fiscal 2028, annual contracts included | 17 Dec 2026, call transcript |
| Micron guidance, quarter to Feb | revenue $68B plus or minus 1.5, gross margin about 87% | 17 Dec 2026 |
| Micron new fabs | first Idaho fab: wafers from mid 2027. Second: cleanroom late 2028. New York: 2030 | 17 Dec 2026 |
| PC and phone demand, Micron's view | PCs down by a low double digit percentage in 2027, phones by mid single digits | 17 Dec 2026 |
| SK hynix long-term agreements | 14 customers, usually five years, more than 50% of 2027 and 2028 capacity; prices move inside an agreed range | Oct 2026, third quarter release |
| Micron forward P/E | 3.75 (GuruFocus, 1 Jan 2027); about 3.9 on fiscal 2027 estimates (Motley Fool, 1 Jan 2027) | close of $680.03 on 31 Dec 2026 |
| History | under 5 times earnings in 2018, just before profit was cut in half | Motley Fool, 1 Jan 2027 |

Read these with care:

- Volume committed is not price fixed. The backlog is counted at minimum prices and SK hynix prices move within a range.
- A low P/E near the top of a cycle is common, because estimates are at their highest. It supports neither side by itself.
- Statements by the makers about demand are the makers' own view.

## Dates

- 8 January 2027: Samsung preliminary fourth quarter results, according to industry sources in The Herald Business of 1 January 2027. Not announced by Samsung in what was read. Analysts compiled by FnGuide expect an operating profit of 126 trillion won.
- SK hynix fourth quarter results and Micron's next report: no date found. Do not give one without a source.
