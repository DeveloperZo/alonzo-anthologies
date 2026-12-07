---
id: 02-config
max_tokens: 512
retries: 2
check: {"type": "json_keys", "keys": ["name", "version"]}
---
## Goal
Reply with one JSON object that has the keys "name" (the string "demo") and "version" (the string "1.0").

## Output format
Only the JSON object.
