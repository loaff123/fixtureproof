# Fixtureproof

[Explore the fixtures · 打开交互演示](https://loaff123.github.io/fixtureproof/)

With twelve games left in the Australian men's league in April 2024, only **three fixtures** could change Melbourne City's top-six status on points. Two were City's own matches. The third was Melbourne Victory against Western Sydney Wanderers.

Fixtureproof counts every win, draw and loss combination for a chosen team. It finds a shortest list of exact results that would force a verdict and shows how it can fail when you remove one condition. Use it to check a club's run-in or explain why a parallel match matters.

## Try two historical tables

Use Node 22 or later from this directory. The commands below work offline with no installation.

```sh
node cli.mjs
node cli.mjs melbourne
node cli.mjs melbourne --json > city.json
node cli.mjs --check city.json
```

The default is Australia before the last two Group B games in July 2023. Of nine combinations, three put Australia through on points, one needs a tiebreak and five put Australia out. A win over Canada is sufficient. A draw leaves a points tie at the cutoff only if Ireland beat Nigeria.

For the interactive view run `python3 -m http.server 3000 --bind 127.0.0.1` and visit http://127.0.0.1:3000/ . The browser runs the solver locally. No account, remote API or build tool is needed.

1. Select the Australia draw and Ireland win cell. The table shows a rank range of 2–3. Clicking a cell previews one completion and leaves the locks alone.
2. Choose **Tiebreak** under **Fewest results needed**. Select **Test without** on a condition. Restore that single result to see the verdict change while every other fixture stays fixed.
3. Select **2024 · Melbourne City**. Step to match 10, then reveal match 11. City's win over Western United secures sixth on points even with one game left. A draw would need a tiebreak in this model.
4. Click **Pivotal** on a fixture to see one context where it matters. With more than two open games, the grid fixes the others to one example. Expand the results list to inspect those assumptions.

## Read the counts

A win gives 3 points, a draw 1 each and a defeat 0. **Safe** includes teams tied entirely inside the qualifying places. **Tiebreak** means a points tie straddles the cutoff. **Out** means enough other teams are strictly ahead. No scorelines, wins-based sorting, head-to-head rules or disciplinary adjustments are modelled. The competition's official answer can be more specific.

Each combination counts once. The numbers are not probabilities. For a fixture, fix all other open results. Count this context once if at least two of the three choices give different verdicts. An already locked fixture has no pivotal count. Every minimum is conditional on the current locks and refers to exact outcomes. Multiple minimum sets may exist. A forced tiebreak means the need for further rules is certain.

## Bring a schedule

Use **Edit schedule** or supply JSON. Two to twelve teams and up to thirty remaining matches are allowed. In the web editor use one team and starting points per line, then one fixture per line. For example, `Australia, Canada, D` locks a draw. Use A for first-side win, B for second-side win or - to leave it open. Applied text selects the first team. The editor uses the selected cutoff, reduced if necessary for a smaller field.

```json
{"teams":["Australia","Canada","Nigeria","Ireland"],"points":[3,4,4,0],"games":[[0,1],[3,2]],"target":0,"slots":2,"locks":[-1,-1]}
```

JSON indices start at zero. Each lock is -1 for open, 0 for first-side win, 1 for draw or 2 for second-side win. Separate rows for the same pair are distinct games. Points must be whole numbers from 0 to 10000. Use distinct short names, starting with a letter or number. Select between one and all but one of the teams as the qualifying places.

`node cli.mjs FILE.json` analyses your input. Preset names are group, melbourne, club and derby. Use --input to print an editable schedule or --json to save the full report. The browser accepts input or report JSON up to 100 KB and recomputes the schedule, ignoring prior analysis. Use --check on a saved report to compare its contents with recomputation, replay the examples and independently enumerate up to twelve open games. Avoid sharing private team details. Downloads include your names, points and locks.

A difficult schedule can exceed the solver budget. Lock more games and retry for a conditional answer. The CLI exits with 3 on a search limit and 1 on rejected input or failed checks. No partial verdict is returned.

## Reproduce

Run `sh tests/run.sh` for all offline checks, including the full enumeration baseline. Browser tests use the locked dev dependencies and Chromium. Set CHROMIUM if the executable is outside /usr/bin/chromium.

```sh
npm ci --ignore-scripts
mkdir captures
CAPTURE=captures BROWSER_TESTS=1 sh tests/run.sh
```

Build a static copy with `sh tests/static.sh ../fixtureproof` using a new destination. See [acceptance criteria](ACCEPTANCE.md), [proof, benchmarks and historical sources](REPORT.md), [raw timings and inputs](results.json) and [MIT licence](LICENSE).

## 简体中文

2024 年澳超男足常规赛还剩 12 场时，只有 3 场能改变墨尔本城按积分能否进入前六的结论。其中两场由自己参赛，另一场是墨尔本胜利对西悉尼流浪者。

本工具精确计算胜、平、负的组合数量，并寻找足以锁定结论的最少额外赛果。点击反例，可在其他赛果完全相同的条件下恢复一场结果，观察结论变化。默认示例是 2023 年女足世界杯 B 组末轮前的澳大利亚队。9 种组合中有 3 种稳进、1 种需要比较同分规则、5 种出局。选择墨尔本城可逐场回放历史结果。

仅按胜 3 分、平 1 分、负 0 分计算。待决表示同分球队跨越晋级线，实际赛事还可能比较胜场数、净胜球、相互战绩等。组合数不表示概率。关键场次计数的分母是其他未锁定比赛的组合数，分子是只改这一场便能改变结论的组合数。矩阵在超过两场未定时只展示一组固定其余赛果的例子。预览不会锁定结果。

运行 `node cli.mjs` 或 `node cli.mjs melbourne` 即可离线体验。网页可编辑 2 至 12 支球队和最多 30 场比赛。每行按前队、后队、结果填写，A 为前队胜，B 为后队胜，D 为平局，短横线表示未定。用英文逗号分隔。JSON 编号从 0 开始，赛果 -1、0、1、2 分别代表未定、前队胜、平、后队胜。

用 `node cli.mjs --check city.json` 核验下载的报告。12 场及以下的未定赛程另做独立全枚举。复杂赛程可能达到预算上限，此时不输出推测结论。可锁定部分场次后重算。输入仅在当前页面处理，刷新前请下载报告。复测命令为 `sh tests/run.sh`。
