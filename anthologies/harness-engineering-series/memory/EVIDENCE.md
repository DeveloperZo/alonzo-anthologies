25 of 25 checks pass

Run: `evidence/20261207-070415` (about 4 min on lemonpepper). Re-check with `.\verify.ps1` (it reads the raw files in that folder, recomputes every check, and exits non-zero on any mismatch, including if this first line is wrong). Tamper test: I edited one raw negative-control response to contain A's fact; verify.ps1 then reported 24 of 25 and exit 1.

Setup: Cognee 1.6.12, Python 3.12.6, answer LLM habaneropowder, **graph extraction gpt-oss:20b**, embeddings nomic-embed-text (768), all on local Ollama.

| # | Check | Evidence (under `evidence/20261207-070415/`) |
|---|---|---|
| 01 | health, extraction model gpt-oss:20b | `001_health.json` |
| 02 | no key -> 401 | `002_auth_missing_key.json` |
| 03 | wrong key -> 401 | `003_auth_wrong_key.json` |
| 04 | wrong Host -> 403 | `004_host_evil.json` |
| 05 | bad bot name -> 400 | `005_bad_bot_name.json` |
| 06 | (a) add 3 facts to A, 2 different to B | `006..010_add_*.json, ids.json` |
| 07 | (b) cognify both, entities > 0 | `011_cognify_a.json, 012_cognify_b.json` |
| 08 | (c) A finds its dog fact | `013_a_dog_chunks.json` |
| 09 | (c) A graph answer: teal | `014_a_color_graph.json` |
| 10 | (c) B finds its own facts | `015_b_cat_chunks.json, 016_b_fruit_graph.json` |
| 11 | (d) NEGATIVE: B chunk search never returns A's facts (3 queries) | `017, 018, 019 neg_b_*_chunks.json` |
| 12 | (d) NEGATIVE: B graph answer about A's dog | `020_neg_b_dog_graph.json` |
| 13 | (d) NEGATIVE: A never returns B's facts | `021_neg_a_cat_chunks.json` |
| 14 | (e) never-added passport number not found | `022_never_chunks.json, 023_never_graph.json` |
| 15 | (f) forget removes 1; B cannot forget A's id (404) | `026_forget_a_dog.json, 027_forget_other_bots_item.json` |
| 16 | (f) Biscuit gone from chunk and graph search | `028, 029 after_forget_dog_*.json` |
| 17 | (f) other A facts still found, list drops the id | `030_after_forget_color_chunks.json, 031_list_a_after_forget.json` |
| 18 | (g) two service processes, separate logs | `service-1.err.log, service-2.err.log` |
| 19 | (g) after restart: lists keep 2 + 2 items | `034_post_list_a.json, 035_post_list_b.json` |
| 20 | (g) after restart: searches still find facts | `036, 037, 038 post_*.json` |
| 21 | (g) after restart: forgotten stays gone, isolation holds | `039, 040 post_*.json` |
| 22 | data folder: one graph store per bot | `data-listing.txt` |
| 23 | Cognee's own logs saved | `cognee-logs/` |
| 24 | timings saved | `timings.json` |
| 25 | OpenCode MCP wrapper over stdio, 4 tools | `mcp-check.json` |

## Timings (from the raw files)
add 0.2-0.5 s. cognify: bot A 60 s (3 facts), bot B 29 s (2 facts), one fact via MCP 91 s. CHUNKS search 0.2-1.4 s (7.8 s right after a restart). GRAPH_COMPLETION 14-20 s. Service ready after restart: 6 s.

## Why graph extraction uses gpt-oss:20b, not the 9B
`habaneropowder` (9B, Q2_0) as the extraction model, same one-sentence test, 4 runs. Logs: `extraction-9b-run*-*.log` in the evidence folder.

| Run | Graph nodes | Result |
|---|---|---|
| 0 (first try) | 2 (chunk + document only) | 0 entities. Only the transcript has the node count; `extraction-9b-run0-cognify.log` is the cognify log |
| 1 | 9 | entities found, answers correct |
| 2 | 9 | entities found (one labelled "softwareproduct") |
| 3 | 5 | partial: lost the color and dog |

gpt-oss:20b gave 9 nodes, 10 edges, correct answers on its test run, and all 25 checks use it. The 9B is not reliable enough for graph extraction: 1 empty, 1 partial, 2 good out of 4. It still answers fine (`GRAPH_COMPLETION` answers come from `MEMORY_LLM_MODEL`, which is `habaneropowder`). The switch is two settings: `MEMORY_EXTRACT_MODEL`, `MEMORY_EXTRACT_ENDPOINT`.

## What does not work, or is weaker than it looks
- **CHUNKS search has no relevance cutoff.** It returns the nearest passages even for a fact never added (check 14 passes because the passport number is absent, but chunks for other facts still come back). Use GRAPH_COMPLETION ("Not mentioned.") when a true "not found" matters, or filter in Studio.
- **Small data only.** Tested with 5 one-line facts and 2 bots. Nothing measured on long documents, many facts, or recall quality.
- **cognify is slow** (30-90 s) and serialized with writes. Studio must run it in the background.
- **Vector files:** the `*.lance.db` folders under `data\` are empty on disk, yet search survives a restart (check 20). I did not find where Cognee 1.6.12 keeps the vectors (likely inside the `.lbug` graph files). Not verified.
- **Windows path limit:** data is reached through a `subst M:` drive (see README). It resets at reboot and is recreated by `start.ps1`. If M: is used by something else, set `MEMORY_SUBST_DRIVE`.
- **Isolation** is per Cognee dataset plus a service-side check. Not tested against a hostile client; the API key is one shared key.
- **OpenCode MCP:** proved over a real stdio MCP client (`mcp_check.py`), not inside OpenCode itself.
- **habanero:** not tested; only the Ollama stand-in. The 9B Q2 alias answered the final answers in these runs.
- Cognee prints a one-time warning about the tokenizer for nomic-embed-text; it falls back to an approximate count.
- `cognee-mcp` (Cognee's own MCP server) was not installed; I wrote a thin wrapper over the HTTP service instead so OpenCode and Studio share one store.
