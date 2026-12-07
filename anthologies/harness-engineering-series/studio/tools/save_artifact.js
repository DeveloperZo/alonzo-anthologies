module.exports = { name: 'save_artifact', description: 'Save an artifact shown in the side panel. type: html, markdown, mermaid or svg. To update an existing artifact pass its id (or reuse the same title); each save makes a new version.',
  parameters: { type: 'object', properties: { title: { type: 'string' }, type: { type: 'string', enum: ['html', 'markdown', 'mermaid', 'svg'] }, content: { type: 'string' }, id: { type: 'string' } }, required: ['title', 'type', 'content'] },
  run: (a, c) => ({ ok: true, ...c.artifacts.save({ ...a, by: c.bot }) }) };
