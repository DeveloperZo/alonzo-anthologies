# Viewport reference list (what each does best, and what Studio takes)

| Reference | Does best | Studio takes (fits Callers -> Routes -> Results) |
|---|---|---|
| Grafana | One time range drives every panel; shared crosshair; click a legend item to isolate a series | Day strip drives the whole view; hover a lane to isolate its stream |
| Datadog | Service map: edge width = traffic; click a node to open a side panel with its own numbers; "last 15m" quick ranges | Ribbon width = tokens; click a caller/route/result opens a right-hand detail panel; Play speeds |
| Honeycomb | BubbleUp: "what is different about the slow ones"; heatmap of latency; click a point to see the raw event | Detail panel lists the raw requests behind any number (the record, not a summary) |
| Langfuse | Trace tree; cost and tokens shown per trace and per model; a model-price table users can edit, with dates | One cost line per source; rates in an editable table with source and date, kept off the main screen |
| LangSmith | Run list with status, latency, cost columns; click for the full run | Recent requests list inside the detail panel: caller, route, tokens, seconds, landed where |
| Helicone | Cost is the headline: spend today, by model, by user; simple cards | Results column leads with spend: "Claude 629k / ~$54", "Kiro 4,564 credits / ~$36" |
| Linear | Fast, quiet, keyboard first: `/` search, `j/k` move, `Esc` closes, `?` shows keys; no spinner flashes | Keys: `Esc` close panel, `Space` play/pause, `L` live, arrows step the replay cursor, `?` help |

Rules kept from the brief: real data only; "no data yet" with a reason; SIMULATED always labelled; minimal first.
