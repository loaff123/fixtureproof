# Checking football qualification claims

## Why a second match can matter

In July 2023 the [Australian national team](https://matildas.com.au/news/whats-needed-ensure-matildas-advance-knockouts-fifa-womens-world-cup-2023tm) and [FIFA](https://www.fifa.com/en/tournaments/womens/womensworldcup/australia-new-zealand2023/articles/australia-qualify-womens-world-cup-last-16-new-zealand-2023) both explained how Australia could progress from Group B. The parallel Ireland–Nigeria match mattered if Australia drew. A result-entry [league calculator](https://www.thefishy.co.uk/football-season.php) can show a selected final table. This project asks two further questions. Which fixtures change the verdict when the other scores are held fixed? What is the smallest set of additional exact results that already settles it?

[Research on qualification and elimination](https://doi.org/10.1515/jqas-2025-0128) discusses the difficulty of the three-point system. This implementation targets small or late-season schedules. It does not claim a polynomial-time solution, a new complexity result or superiority to a commercial solver. The club use case is inferred from published permutations. There was no user study.

## Historical checks and data

The examples use small factual inputs. No team marks, photos, article wording or third-party code are bundled.

- 2023 Women's World Cup, Group B before the last round. Australia 3, Canada 4, Nigeria 4, Ireland 0. The final two pairings produce nine assignments. A win over Canada guarantees progress. A draw and Ireland victory leave Canada on 5, Australia and Nigeria on 4, Ireland on 3. Without goals that gives a cutoff tie. Australia losing guarantees elimination. Fixtures are numbered for display without a home-advantage model.
- Australian men's 2023–24 regular season, after 16 April 2024. We subtracted the points awarded in the final twelve games from the [official final ladder, season guide](https://aleagues.com.au/wp-content/uploads/sites/17/2025/10/Isuzu_UTE_A-League_2025-26_Season_Guide.pdf#page=479). The pairings and outcomes are cross-checked against the [RSSSF season archive](https://rsssf.org/tablesa/aus2024.html), [20 April match report](https://aleagues.com.au/news/aleague-men-western-sydney-wanderers-melbourne-city-wsw-match-report-goals-highlights/), [final-round preview](https://aleagues.com.au/news/aleague-men-state-of-play-round-26-premiership-top-six-top-four-elimination-finals/) and [finals announcement](https://aleagues.com.au/news/a-league-men-finals-series-fixtures-matches-format-details-top-six-tickets-wanderers-city-sydney-victory-mariners-phoenix/). Central Coast against Adelaide was postponed to 1 May. Same-date ordering is for replay. Team names are abbreviated.
- For Melbourne City and six places, 177,147 assignments were safe, 39,366 needed tiebreaks and 314,928 were out. The counts sum to 531,441. Fixture 2 against the Wanderers was pivotal in 157,464 of 177,147 contexts. Victory against the Wanderers and City against Western United were pivotal in 78,732 and 59,049 respectively. No other fixture could change the category on its own.
- After the first ten actual results, each category had three completions. A City win locked in the top six, a draw left a tie on points and a loss put City out. Official rules could reject a team even in our tiebreak category. The actual win produced 39 points and rank six. We checked the full closing points vector and all 13 replay checkpoints. Because the opening points were reconstructed from the closing table, that vector check catches transcription errors but is not independent predictive evidence.
- The six-team club and two-team derby schedules are deliberately synthetic. In particular the 30-match derby stresses repeated subproblems. It is not a normal tournament format.

## Counting and proofs

Let k be the number of qualifying places. For the target on p points, count opponents strictly above p and opponents at least level with p. At least k strictly higher means out. Fewer than k at least level means safe. All other cases need tiebreaks. Each locked match contributes its points exactly once.

### Reduced ternary diagram

engine.mjs resolves open games involving the target first. For a fixed remaining suffix, a team's possible score lies between its current points and those points plus three per remaining match. Early terminal tests compare candidate intervals with the target interval. For example, k opponents guaranteed to reach at least the target maximum and fewer than k who can beat the target minimum together guarantee a tie at the cutoff. These tests need no assumption that extreme scores can occur simultaneously.

Opponents permanently above the target contribute one fixed count. Those permanently below can be dropped. Their identities are immaterial because the cumulative effects on the still relevant opponents depend only on the remaining fixtures and outcomes. Settled ties are collapsed when both teams have no games left. All other scores retain their team index. The key includes the fixture position and current target score. Distinct prefix paths to the same key have the same residual classification function.

Each internal node represents the next relevant fixture and its three ordered children. Identical triples at a given level share a node. If all children coincide, skip that level. A forward traversal propagates integer multiplicities through **every** level, even when the next decision is later. This retains the threefold factor of an irrelevant game. All counts are at most 3^30 = 205,891,132,094,649, safely below 2^53.

### Matched changes

For one open match, split its prefix into three conditional nodes. Traverse those nodes together, assigning the same suffix choices to each. If all three nodes coincide, the suffix cannot witness a change. Three terminal labels with at least two different values contribute one context, multiplied by powers of three for skipped positions. Memoise ordered triples and weight the sum by prefix multiplicity. Retain one path for replay. With m open games the denominator is 3^(m−1), not three times that number. Counting the change in marginal totals would lose compensating switches.

### Shortest sufficient conditions

For a requested verdict, maintain a set of residual nodes that must all reach it. Leaving a fixture open requires the union of all three child sets to accept the same suffix. Fixing it costs one and follows the same chosen branch everywhere. A skipped fixture leaves that node unchanged. Remove duplicate nodes and already satisfied terminals. A conflicting terminal makes the branch infeasible.

For one node with child costs a, b, c, a lower bound is the smaller of 1 + min(a,b,c) and max(a,b,c). The latter relaxes the shared-suffix requirement. Take the maximum bound over obligations. Iterative deepening with memoised failed budgets and exact successes stops at the first feasible size. The search is exhaustive over relevant exact locks. Any outcome of a skipped fixture would give the same residual function, so fixing it cannot improve a minimum. For each returned condition an independent traversal of the diagram seeks a completion outside the requested category after removing that condition. Restoring it in this example changes the verdict. This demonstrates necessity within that set. Global minimality follows from the search, not from the removal tests alone.

## Evidence and costs

- tests/oracle.mjs uses a sorted rival threshold, then projects each complete assignment onto every partial assignment. Seed 730621, 640 generated cases plus nine fixtures, 49,599 completions, 216,835 partial assignments, 82,083 single-match contexts. It checked 891 swing examples, 1,133 minimum proofs and 1,581 removal examples. Seven deliberate corruptions were caught, including a redundant condition and an unchanged verdict.
- tests/full.mjs allocates one byte for each of 4^m partial assignments. A wildcard combines three masks by bitwise union. A one-wildcard mask with multiple verdicts contributes one pivotal context. Single-verdict masks give the fewest specified games. This independently checks the main quantities up to twelve open fixtures. For the 30-game derby the centre coefficient of (1 + z + z²)^30 counts tied schedules and also counts pivotal contexts for any one fixture. There are 18,252,025,766,941 of each. Safe and out each take at least 16 fixed outcomes. Forcing equality requires all 30.
- The downloadable report records the full input, counts, matched examples, minimum pins, supporting completions and counterexamples. The CLI checker recomputes a deterministic report and replays the evidence. Through twelve open games it also checks the separate full-table baseline and forces each returned condition set. Above twelve games the general checker depends on the original solver. It cannot establish that the report uses your intended inputs. Inspect them separately.

[Raw measurements, schedules and failure fixture](results.json). Linux AMD EPYC 9V74, Node 24.22.3. One thread per method, identical schedules and locks, three warm-ups and 20 measured calls. Median and nearest-rank p95 in milliseconds. The flat baseline computes counters and minimum sizes. The diagram also constructs replay examples. Timing excludes parsing, worker startup, UI and audit. State counts and flat cells are different units and do not measure equivalent memory.

| Schedule | Open | Expanded states | Flat cells | Diagram median / p95 | Flat median / p95 |
|---|---:|---:|---:|---:|---:|
| Group B | 2 | 2 | 16 | 0.238 / 2.181 | 0.006 / 0.010 |
| Club, two draws fixed | 10 | 2,094 | 1,048,576 | 22.87 / 102.45 | 21.81 / 26.86 |
| Melbourne City | 12 | 33 | 16,777,216 | 0.17 / 1.12 | 238.29 / 343.70 |
| Club | 12 | 7,525 | 16,777,216 | 117.47 / 426.24 | 265.76 / 374.80 |
| Repeated derby | 30 | 2,720 | Skipped | 181.90 / 361.03 | Skipped |

The flat method was faster on small cases. The 12-game club had a lower diagram median but a higher p95. The late-season data compress especially well because most opponents can be classified early. Timings vary with shared CPU load. No general speedup is implied.

A different 30-match, 12-team input stored as hard in results.json exhausted 90,000 expanded states. Its answer remains unknown. The default solver also stops at 2,300,000 work units, charging diagram visits, triple visits, proof obligations and witness traversal. These limits bound search effort, not wall time or bytes. Simultaneous node sets and triples can be large. The worst case is exponential. The browser uses a worker that is replaced on a new request and suppresses stale output. Pinning results reduces the problem but changes the question.

## Interface and licences

The static package runs the same engine as the CLI. Chromium checks use a real project subpath at 1280 and 390 CSS pixels. They exercise arrow keys, switches, counterexamples, downloads, file imports, invalid inputs, historical replay, a budget stop and recovery. Automated axe checks cover selected WCAG tags. Physical devices and screen readers were not tested.

Original software and synthetic examples use the MIT licence. Historical facts are identified above. No affiliation or endorsement is implied. Dev dependencies include Playwright (Apache-2.0) and axe-core (MPL-2.0), locked in package-lock.json. Neither is shipped to the static site.
