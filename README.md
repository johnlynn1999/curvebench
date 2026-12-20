# Curvebench

[Open Curvebench](https://johnlynn1999.github.io/curvebench/) · [Firefox shortcut icon](https://johnlynn1999.github.io/curvebench/curvebench.png?v=3)

Explore the Pareto frontier across all model and effort settings, then compare two to five families. Curvebench opens on **Artificial Analysis**. Use the benchmark menu by the logo to switch to **AA v5.0 archive**, **Agent Arena Index** or **SWE-bench Pro**. All bundled datasets and the charts work offline. The interface uses the operating system’s font. **System** follows your device’s appearance, including changes while the page is open. **Light** or **Dark** saves an override in this browser.

## Explore the Pareto frontier

The top chart uses the full active dataset. Each square represents a model and effort. Blue markers show settings for which no alternative is at least as good on both axes and strictly better on one. Lower cost or time is better. Higher score is better. If two settings have identical scores, only the lower cost or faster one qualifies. Exact ties share the same position. Connecting lines guide the eye between discrete settings.

- Switch between **Cost** and **Time** to recompute the frontier. The time view leaves out missing measurements and reports how many it omitted. It is unavailable when no times are listed. A zero-minute point requires the linear axis.
- **Log** and **Linear** change only the spacing of the overview. The comparisons below still use log cost.
- Click the frontier or effort chart to enable mouse controls. A blue outline marks the active chart. Scroll over the plot to zoom around the pointer, then hold the left mouse button and drag to pan. Click outside or press Escape to resume normal page scrolling while keeping your view. Each chart also has **−**, **+** and **Reset view** controls. With the chart focused, use + or − to zoom, the arrow keys to pan and Home to reset. Zooming leaves the full dataset and comparison calculations unchanged.
- Hover for details. Click or tap a marker or label and assign its family to a letter, or use the plus button to add it to your comparison. Use **Next point** to reach overlapping markers. Keyboard users can Tab into the chart, navigate using arrow keys and press Enter to select a point.
- Expand the count below the chart to see every frontier row, including those whose labels do not fit. The comparison tables and effort curves below are independent of this overview.

## Run locally

Unzip the project if necessary and open `index.html`. For consistent storage across visits, serve the folder over HTTP. From the directory containing `index.html`, run

```sh
python -m http.server 8216 --bind 127.0.0.1
```

Open [http://127.0.0.1:8216/](http://127.0.0.1:8216/). Use `python3` if needed. Stop the server with Ctrl+C. There is no build step, backend, package install, or API key. Only an explicit update, a URL import or following an external link needs network access.

## One-click Artificial Analysis updates

Select **Artificial Analysis** and click **Update data** next to **Add point**. The button fetches data immediately. No URL, pasted table, account, or scheduled job is required. The same button is available under **Manage data**.

The browser checks two community snapshots of the [Artificial Analysis](https://artificialanalysis.ai/) free API, [Model Rankings](https://github.com/kylemathias/model-rankings) and [Best Value Model](https://github.com/terryds/bestvaluemodel). It requests one public JSON file per mirror from GitHub without sending credentials or your saved points. This is an on-demand check, and mirrors may lag the official leaderboard. The result shows the snapshot date, index version, point count and chosen source. The date is the mirror’s publication date.

- Within the same version, matching points update and new efforts appear automatically. Unmatched local entries stay visible with a snapshot warning. **Undo** restores the prior data while the update notice is visible, before a reload or further edits.
- Local edits, manual imports and changes of index version require confirmation before replacement. Switching versions replaces all AA rows to avoid mixing incompatible scores. Arena and SWE-bench data stay separate.
- Only scored rows with a positive cost per task qualify. The two feeds omit time per task and may round scores to whole points. For a matching model, effort, date, version, cost and score at the published precision, the app retains the more precise local value and time estimate. Other incoming rows show a dash for missing times.
- The newest valid date wins, then the higher index version and broader coverage. Ties prefer Model Rankings. If one feed fails the other can still supply an update. Older snapshots or failures of both feeds leave your data unchanged.

The December 19, 2026 browser test loaded 92 points across 39 families. **Reset to built-in data** restores the original 61-point offline snapshot.

## Benchmark coverage and sources

Each benchmark has its own cost definition, scores, local edits, reset and import/export. Never interpret scores or dollar amounts from different workloads as interchangeable.

### Artificial Analysis Intelligence Index v5.1

The December 19, 2026 snapshot includes 61 settings across 13 families. It covers the five standard efforts for Sonnet and Opus 5.5. Families vary in the levels they offer. Only settings with a published score and positive cost are included. For example, GPT-6.3 Astra Persistent lacks a matched score. The collection is a curated subset of the [Artificial Analysis](https://artificialanalysis.ai/) leaderboard.

The horizontal axis is the weighted mean cost of an Intelligence Index task. Times are estimates from token volume and provider throughput. They exclude tool execution. See the [AA methodology](https://artificialanalysis.ai/methodology). Timing can change as measured speeds change. Model pages linked below provide the time estimates and allow cross-checking scores. Index precision follows the source, with whole-point scores for some families.

| Families and time estimates | Published scores and USD costs |
|---|---|
| [Sonnet 5.5](https://artificialanalysis.ai/models/claude-sonnet-5-5), [Opus 5.5](https://artificialanalysis.ai/models/claude-opus-5-5) | [Fello AI’s December 19 comparison](https://felloai.com/claude-opus-vs-sonnet/) |
| [Gemini Helium](https://artificialanalysis.ai/models/gemini-helium), [Gemini 4 Hydrogen](https://artificialanalysis.ai/models/gemini-4-hydrogen), [GPT-6.2 Sol](https://artificialanalysis.ai/models/gpt-6-2-sol) | [Capital and Compute’s December 19 comparison](https://capitalandcompute.net/blog/gemini-helium-pricing-benchmarks/) |
| [Fable 5.2](https://artificialanalysis.ai/models/claude-fable-5-2), [GPT-6.3 Astra](https://artificialanalysis.ai/models/gpt-6-3-astra), [GPT-6.1 Terra](https://artificialanalysis.ai/models/gpt-6-1-terra), [GPT-6 Luna](https://artificialanalysis.ai/models/gpt-6-luna) | [AI Stats](https://aistats.jonathanrreed.com/) v5.1 observations |
| [Claude Haiku 5.5](https://artificialanalysis.ai/models/claude-haiku-5-5), [Gemini 4 Neon](https://artificialanalysis.ai/models/gemini-4-neon), [Gemini 4 Carbon](https://artificialanalysis.ai/models/gemini-4-carbon) | AI Stats effort tables for [Haiku](https://aistats.jonathanrreed.com/models/claude-haiku-5-5-medium), [Neon](https://aistats.jonathanrreed.com/models/gemini-4-neon), [Carbon](https://aistats.jonathanrreed.com/models/gemini-4-carbon) |
| [Grok 4.7](https://artificialanalysis.ai/models/grok-4-7) | [AI Stats](https://aistats.jonathanrreed.com/models/grok-4-7-high) and [Fello AI](https://felloai.com/grok-vs-claude/) |

The [official AA API](https://artificialanalysis.ai/data-api/docs/reference) requires a key for direct calls. Curvebench uses the [public mirrors](#one-click-artificial-analysis-updates) and credits Artificial Analysis. No requests are made to its leaderboard pages by the update code.

### GPT-6.1 Sol and the Artificial Analysis v5.0 archive

[Open GPT-6.1 Sol versus GPT-6.2 Sol](index.html?snapshot=aa50) or choose **GPT-6.1 Sol (v5.0 archive)** from any current Artificial Analysis model picker. When the current data lacks this model, the shortcut switches all selected curves to the same older index. It keeps the other selections when available. The **AA v5.0 archive** option in the benchmark menu also opens this snapshot. Select **Artificial Analysis** to return to the live view.

The [December 17, 2026 Best Value Model snapshot](https://github.com/terryds/bestvaluemodel/blob/992d80d0a748e97b7145bad4fbb9f772fe964e61/data/models.json) reports [Artificial Analysis](https://artificialanalysis.ai/) v5.0 scores and costs. The app includes 119 points for 44 families, including all five scored efforts for GPT-6.1 Sol. Task times were unavailable. Archive edits and exports use the independent benchmark ID `aa50`. Refreshing the current benchmark leaves the archive unchanged.

### SWE-bench Pro

The coding view covers seven settings on [Anthropic’s 478-problem subset](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence). Scores mean percent solved. A difference of one point means one percentage point. Costs represent USD per attempt. These runs differ from the full leaderboard and from Anthropic’s separate 463-problem run.

Opus 5.5 uses directly reported costs per task. The dagger (†) marks derived estimates. Sonnet 5.5 High and Fable 5.1 High use published, rounded cost per solve multiplied by pass fraction. Anthropic reports Sonnet Medium about seven points below High at about 59% of its cost, so the Medium score and cost are both approximate. Estimates inherit rounding error. Costs shown to extra decimals distinguish small amounts and do not imply extra measurement precision. No time measurements or missing Max runs were inferred.

### Agent Arena Index

The [Arena](https://arena.ai/leaderboard/agent) view uses the supplied December 6, 2026 snapshot with 21 points across 17 families. Cost is the 60-day median per task. An asterisk flags Sonnet 5.5 High from another snapshot. The original Arena storage key is preserved.

## Read the comparison

- **Compare models** starts with two families each time you open the app. **Add model** adds another family with overlapping measurements where possible. Change any selection with its dropdown. The limit is five distinct models or the number available in the active dataset, whichever is smaller. Use the × beside a model to remove it from the comparison. Its data stays in the dataset.
- With two families, both directions appear side by side. With three to five, choose a **Reference model** to supply the observed effort rows. Each alternative column shows its estimate alongside the reference model’s point advantage or savings. Positive differences favor the reference model. Switch the reference to see other pairings. Marginal returns are shown separately for each model.
- Each family has a distinct color and line pattern. Selecting a model already in another slot swaps the two. The two-model view also has a swap button. **Show other models** includes the other points in the axis ranges. Hover a point or focus a selected marker with Tab for its measurements. The legend below the chart shows the shapes of the active effort levels.
- The chart joins points in increasing cost order. A dash in the minutes column means no measurement was available.
- **Same cost** estimates the other family’s score at each listed cost by interpolating between its neighboring points on a log-cost axis.

```text
t = (ln(cost) - ln(cost1)) / (ln(cost2) - ln(cost1))
estimate = index1 + t × (index2 - index1)
Δ points = observed index - estimate
```

Positive differences favor the family named above the table. Calculations use stored numbers before display rounding. On Arena, at $5.03 the Opus estimate is 1,327.7 and Sonnet Max scores 1,289, a difference of −38.7 points. At $2.43 Opus High leads the Sonnet estimate by 24.5 points.

An exact cost uses the observed score. A one-point family only has a score at its own cost. If several efforts have the same cost, the comparison uses the highest score there. Costs outside the observed interval show **Out of range**.

**Same score** inverts each cost-ordered segment, interpolating the logarithm of cost at a target score. If the curve reaches the same score several times, the cheapest exact crossing wins. There is no extrapolation. The slider uses the common score range. If three or more models have no common range, the slider follows the reference model and marks unavailable estimates as out of range. Each table reports savings as 100 × (1 − listed cost / other estimated cost). The slider compares costs at the chosen score and identifies the lowest available estimate. For example, at an AA score of 52, Opus is estimated at $6.35 and Sonnet Max costs $12.25. Intermediate points describe the curve, not discrete API settings.

**Marginal returns** orders rows by effort. The rate is the score change divided by the increase in USD per task. Flat or falling costs are labeled separately. Available settings can skip levels. A small or negative gain can reflect measurement noise.

## Optional bulk editing

1. Select **Artificial Analysis → Manage data → Bulk edit**. This file and table editor is separate from the one-click update.
2. Select **Edit selected models** to start with the selected curves, paste a table including headers, or use **Load file** for a CSV, TSV or JSON file. The **Load from URL** option takes a public HTTPS data file in the same formats. Its host must allow browser access from your site. Only press **Load** with a direct file URL you trust. No automatic checks or scheduled downloads run. The app does not scrape leaderboard pages.
3. Check the source date and index version. A table with an Observed date and Index version or an exported snapshot with metadata can supply them. Without these fields the current dataset’s values are prefilled. Adjust them if needed.
4. Review the old and new values. **Matching efforts** adds new points, updates each matching family and effort, and retains the rest. Retained rows from another snapshot get an asterisk. With no Minutes column, existing times from the same snapshot are kept. Blank cells in an explicit Minutes column clear those times.
5. Press **Apply update** to save. **Entire dataset** removes absent rows and requires confirmation. Select it to change index versions. Export a backup first if you need to keep an older version.

Example CSV for the built-in version

```csv
Model,Effort,Index,Cost,Minutes
Claude Sonnet 5.5,High,37.7,1.98,8.5
Claude Opus 5.5,Medium,44.7,2.91,8.2
```

Tab-separated tables and Markdown tables also work. The parser recognizes paired columns such as `Opus 5.5 score` and `Opus 5.5 cost per task` beside one Effort column. It also accepts Model record, Intelligence Index, and USD / AA Index task columns with effort in parentheses. Use one row per model and effort. Missing efforts without a recognizable suffix become Default. Costs must be per index task in USD. For JSON, use a Curvebench AA export or the points array described below. Invalid rows block the whole update.

## Edit, back up, and restore

Use **Add point** to enter a new family or choose an existing one. The pencil and trash icons edit and remove rows. **Manage data** lists all families. A repeated model and effort replaces the previous point, ignoring model name capitalization and extra whitespace.

Edits are stored in localStorage for the current browser and origin. A different port, hostname, device, or browser has a separate copy. Storage for file URLs varies by browser. Use **Export JSON** before moving machines, resetting, importing, or refreshing. These operations replace the current dataset after confirmation. **Reset to built-in data** restores the original snapshot.

**Import JSON** accepts an exported object or a bare array for the active benchmark. Exports carry a `benchmark` field (`aa`, `aa50`, `arena`, or `swe`). Switch to Arena to load a legacy Arena backup. This example array is for Arena.

```json
[
  {"model":"Claude Sonnet 5.5","effort":"High","index":1202,"cost":0.76,"minutes":2.3,"mixed":true},
  {"model":"Claude Opus 5.5","effort":"High","index":1280,"cost":2.43,"minutes":5}
]
```

Use numeric scores and positive USD costs. SWE-bench scores must be between 0 and 100. Minutes are nonnegative or null and may be omitted. The optional `mixed` flag marks a different snapshot and `approx` marks a derived estimate. Valid efforts are Non-reasoning, Minimal, Low, Medium, High, xHigh, Max, Persistent and Default. The full export also stores source, date, and edit status. Invalid rows cancel an import.

## Refresh Arena from Hugging Face

Choose **Agent Arena Index → Manage data → Refresh data**. Review the date and counts before replacing your data. Refresh only changes this browser’s Arena copy. **Time per task is absent from the current public dataset**, so new rows have blank times. Old times are never carried into a new snapshot.

An optional command-line alternative uses Node.js 20 or later. Run `node refresh.js` in the project folder. This creates a dated `arena-YYYY-MM-DD.json` in the current directory without overwriting existing files. Load it with **Import JSON**. Keep private exports out of your public repository.

The source is [lmarena-ai/leaderboard-dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset) by Arena, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app adapts the latest overall rows, joining [agent_capability](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/viewer/agent_capability) for `index_score` and [agent](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/viewer/agent) for `cost_per_task_p50` by model name and publication date. Recognized effort suffixes are separated from the family name. Untagged models get Default. Missing or nonpositive costs are skipped. The December 18, 2026 test run yielded 76 usable points out of 78.

The browser and script query the Hugging Face dataset viewer in pages of 100 rows, up to 10 pages per table, with no background polling. If the dates disagree or the network request fails, saved points remain unchanged. The app does not extract data from Arena pages. See [Arena’s terms, section 5](https://help.arena.ai/articles/5629909088-terms-of-use).

## Publish on GitHub Pages

1. Create a GitHub repository and put the files from this folder at the repository root so `index.html` sits alongside `style.css`, `app.js`, `chart-view.js`, `chart.js`, `frontier.js`, `data.js`, `aa-update.js`, `curvebench.png`, `chart-4.4.1.umd.js` and `chart-LICENSE.md`. Commit to `main`.
2. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose **main** and **/(root)**, then **Save**.
4. Once deployment finishes, open **Visit site**. All asset paths are relative, including under a project subdirectory.

See [GitHub’s publishing source guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). For Netlify, deploy the folder containing `index.html` directly without a build command. Each visitor starts with the built-in snapshot. Local browser edits are never published.

The bundled [Chart.js 4.4.1](https://github.com/chartjs/Chart.js/releases/tag/v4.4.1) library is distributed under the [MIT license](chart-LICENSE.md). The local `chart.js` file draws the custom markers, effort labels and accessible tooltip targets on top of the Chart.js axes and lines.
