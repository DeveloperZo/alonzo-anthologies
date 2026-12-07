---
id: 01-textstats
write_to: lib/textstats.py
max_tokens: 1024
retries: 2
check: {"type": "contains", "text": "def word_count"}
---
## Goal
Write a small Python module with one function word_count(text) that returns the number of whitespace-separated words in text.

## Output format
The complete Python file only, no commentary.
