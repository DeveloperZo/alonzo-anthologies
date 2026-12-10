# R7 research: what to keep and what to leave out of the Viewport

Dated 2026-12-08. Each row: source, what it does, the principle taken. "Left out" says what the source taught us NOT to put in v1.
Source quality is marked: **P** = primary page read in full or in part this session; **S** = search snippet only (not read in full); **X** = not sourced, no claim made.

## A. Games and simulations

| Source | What it does | Principle taken | Left out because of it | Q |
|---|---|---|---|---|
| Factorio Production statistics, [wiki](https://wiki.factorio.com/Production_statistics) | One window of produced vs consumed per item, with time scales from 5 s to 1000 h. Warns that low timescales are inaccurate from few samples, and that one dominant item compresses the graph so others cannot be read. | Rate needs a window; a short window is noisy, so show a rate only with enough samples. A big item must not flatten a small one: scale per item or use a compressive scale. | A multi-series chart. Tokens differ 50:1 between home and frontier, so width uses sqrt, and each route gets its own number. | P |
| Factorio Friday Facts #408, [post](https://factorio.com/blog/post/fff-408) | Adds one derived "Science" item to the statistics because raw science-pack consumption misses productivity bonuses. Splits statistics per surface. | Show the outcome unit (items made), not only the input spent. Split by place (our origin machines). | Per-item breakdown. | S |
| Dyson Sphere Program BetterStats, [mod page](https://thunderstore.io/c/dyson-sphere-program/p/brokenmass/BetterStats/) | Adds maximum theoretical production beside actual to the stats panel. A Steam thread notes the panel is a snapshot of what is flowing, not of what is wrong. | Efficiency reads as actual against a reference. A rate shows state, not cause. | The theoretical-maximum line. Earned later (see CONCEPT). | S |
| Oxygen Not Included overlays, [wiki](https://oxygennotincluded.wiki.gg/wiki/Overlays) | 17 overlays, one per question (oxygen, power, plumbing...), toggled by key. Only one shown at a time. | One question per view. Do not stack layers. | Every overlay but the first. The v1 frame is the "tokens, items, value" overlay and nothing else. | P |
| Mini Metro, Dinosaur Polo Club [site](https://dinopoloclub.com/games/mini-metro/), [Game Developer postmortem](https://www.gamedeveloper.com/audio/postmortem-dinosaur-polo-club-s-i-mini-metro-i-) | A subway map as the whole screen: stations, coloured lines, moving trains. Almost no chrome. | Topology can be the whole interface. Colour names a line; motion shows load. | Menus, legends, panels. | S |
| Cities: Skylines traffic view | Roads coloured green to red by congestion. Players report red spots can mean slowdown, not volume (Steam thread, [link](https://steamcommunity.com/app/949230/discussions/0/3877095833480113464/), 2023). | A colour scale that mixes two meanings misleads. Colour = category here; magnitude = width. | A green-red health scale on flows. | S |
| EVE Online Overview, [support](https://support.eveonline.com/hc/en-us/articles/203273831-Overview-Settings), [EVE Uni](https://wiki.eveuniversity.org/Overview_settings) | A filtered list plus map brackets. Presets decide what is shown; filters are the core. | Filtering is the way to earn complexity: start with the minimum, add a filter when a question demands it. | Any list of requests. | S |
| StarCraft II, Elite Dangerous, FTL, Frostpunk | Searches returned forum threads and job posts, no designer write-up or GDC talk I could read. | None claimed. | Nothing is justified by these sources. | X |
| Satisfactory | Not searched successfully. | None claimed. | | X |
| simulateitnow.com, "The Vanes Before the Mouth 3D", [link](https://simulateitnow.com/sim/vanesBeforeTheMouth3D), opened and watched in a browser on 2026-12-08 (screenshot `evidence/vanes-3d.png`) | A calm isometric floor with lots of empty space. Hundreds of capsule agents flow toward one narrow door; the ones jammed at the door turn red, and the free ones stay blue. The HUD is one plain sentence ("A packed hall rushes one narrow door. Watch the arch lock."), one big number ("554 out in 5 seconds"), one comparison line and five large toggles. | One sentence of plain truth plus one big number is the whole HUD. Red is kept for exactly one meaning: stuck. Empty space keeps the eye on the change. | The user called it "just inspiration, not a rewrite", so the isometric crowd scene is not used. Red for waiting is held back until wait time is measured (CONCEPT 7). | P |
| simulateitnow.com (the user's style reference), screenshot `evidence/simulateitnow.png` taken 2026-12-08 | Light, soft isometric scene. Small discrete agents in two hues (blue, orange) walk streets between buildings. Very little text. | The unit of flow is a visible thing; two hues carry the story; calm light palette. | Isometric 3D buildings. A flat layout carries the same topology with less ink. Earned later if the user wants depth. | P |

## B. Ops topology and flow

| Source | What it does | Principle | Left out | Q |
|---|---|---|---|---|
| Netflix Vizceral, [repo](https://github.com/Netflix/vizceral), [wiki](https://github.com/Netflix/vizceral/wiki), [blog 2016](http://techblog.netflix.com/2016/08/vizceral-open-source.html) | Animated traffic between regions and services on a canvas. Three zoom levels: region, service, one service in focus. Netflix says the aim was system intuition at a glance. Repo says it is no longer maintained. | Levels of detail: show the top level first, drill down on demand. Motion = traffic. | Levels 2 and 3 (per-service detail). Earned later. | P |
| Kiali topology, [docs](https://kiali.io/docs/features/topology/) | Service graph. Circle density = request rate, speed = response time, red diamonds = errors. Edge colour = health. Pause and replay. | Particle density can carry rate. Errors need a different shape, not just a different colour. Replay is a feature of the graph itself. | Replay (earned later), error shapes (earned later). | P |
| Grafana node graph, [docs](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/node-graph/) | Two tables, nodes and edges. Optional fields: main stat, secondary stat, colour, edge thickness, dashed line. | The data model is nodes plus edges, each with one or two stats. Dashed = not live. Adding a node is adding a row. | Arc borders, icons. | P |
| Datadog Network Map, [docs](https://docs.datadoghq.com/network_monitoring/cloud_network_monitoring/network_map/) | Directional topology of dependencies. | Direction matters; flows are not symmetric. | Latency and error overlays. | S |
| Cloudflare Radar, [docs](https://developers.cloudflare.com/radar/) | Global traffic and attack views. | Source-to-target framing. | Geography. | S |

## C. Perception

| Source | Principle | Applied as |
|---|---|---|
| Healey, preattentive processing, [NCSU page](https://www.csc2.ncsu.edu/faculty/healey/PP/) (S) | Hue, size, intensity, orientation and motion are detected without focus. | Hue = route type (blue home, orange frontier). Width = tokens. One big number per route. Motion only on live flow. |
| Tufte, data-ink ratio ([summary](https://infovis-wiki.net/wiki/Data-Ink_Ratio)) (S). Wilke warns against over-erasing ([book](https://clauswilke.com/dataviz/balance-data-context.html)) (S) | Erase non-data ink. Keep context that carries data. | Every element answers one of the user's questions or is removed. The one footer line stays because it defines "item" and "token". |
| Weiser and Brown, Designing Calm Technology 1995, [paper](https://calmtech.com/papers/designing-calm-technology) (P) | Information moves between periphery and centre. A hanging string twitching with network load shows rate with no reading. Notes a game may want to excite. | Quiet state is quiet: no motion when nothing flows, so a new flow draws the eye. |
| Color for category vs magnitude (common practice; no single primary source read) | Do not use one hue scale for both. | Hue only for category. Magnitude only by width and number. |
| Log or compressive scales | Needed when values span orders of magnitude. | Ribbon width = sqrt(tokens), minimum 5 px so a small flow stays visible. Numbers stay exact. |
| Motion as data | Kiali (P) uses density and speed. | Dot count rises with live tokens per second. |

## D. Efficiency and yield in games (steering 3)

Factorio shows produced and consumed per item per window (P). FFF-408 adds a derived outcome item (S). DSP BetterStats adds a theoretical maximum (S). None of these shows "outcome per input" as one headline ratio. So the ratio is our own derived figure. Rule taken from Factorio: say the window and sample size, and do not trust a ratio from a small sample (the quiet frame shows no ratio when no item has finished).

## E. What the research says to leave out of v1
Slots, context fill, health panels, tables, per-item charts, geography, isometric depth, replay, error glyphs, theoretical maximum. Each appears in CONCEPT.md under "Earned later" with a trigger.
