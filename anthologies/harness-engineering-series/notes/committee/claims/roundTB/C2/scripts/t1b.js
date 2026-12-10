const { req } = require('./t.js');
(async () => { const x = await req('GET', '/api/factory/status'); const j = JSON.parse(x.b); console.log(JSON.stringify(j.checks.find((c) => c.id === 'processes'), null, 1).slice(0, 1500)); console.log(JSON.stringify(j.why).slice(0, 300)); })();
