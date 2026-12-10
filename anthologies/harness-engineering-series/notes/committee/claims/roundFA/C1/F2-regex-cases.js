// Re-implements viewport.js:717-737 selection and state expression on sample command lines (no live effect).
const sup = (c) => /supervisor\.ps1/.test(c), run = (c) => /pipeline\.py"?\s+run\b/.test(c);
const cases = {
  'real runner': 'python.exe F:\\...\\pipelines\\pipeline.py run --root X',
  'real supervisor': 'powershell.exe -File F:\\...\\pipelines\\supervisor.ps1',
  'decoy: unrelated shell that greps for supervisor.ps1': 'powershell.exe -Command "Select-String supervisor.ps1 notes.txt"',
  'decoy: editor/shell mentioning pipeline.py run': 'powershell.exe -Command "echo pipeline.py run"',
  'runner started as module (no pipeline.py)': 'python.exe -m pipelines.pipeline run',
  'control: unrelated process': 'powershell.exe -Command "Get-Date"',
};
for (const [k, c] of Object.entries(cases)) console.log(k.padEnd(55), 'sup=', sup(c), 'run=', run(c));
