// Test-runner auth for Studio, the way a real user does it: the per-boot Studio key is read from the secrets folder
// (%USERPROFILE%\.studio\secrets\studio-key-<port>, outside the repo) by THIS test process only. Browsers log in by
// opening /login?k=<key> (which sets the HttpOnly studio_k cookie), and API calls send the x-studio-key header.
// The key is never printed, logged or put in any environment variable.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
function studioAuth(base) {
  const port = new URL(base).port || '80';
  const dir = process.env.STUDIO_SECRETS_DIR || path.join(os.homedir(), '.studio', 'secrets');
  let key = '';
  try { key = fs.readFileSync(path.join(dir, `studio-key-${port}`), 'utf8').trim(); } catch {}
  return {
    key,
    ok: !!key,
    headers: () => (key ? { 'x-studio-key': key } : {}),
    // log a Playwright page in like the user does (open the login link), then come back to `then`
    // (ends on about:blank so the test's next goto is a full page load, not a hash change on the already-open app)
    async login(page, then) { await page.goto(`${base}/login?k=${key}`); await page.goto('about:blank'); if (then) await page.goto(base + then); },
  };
}
module.exports = { studioAuth };
