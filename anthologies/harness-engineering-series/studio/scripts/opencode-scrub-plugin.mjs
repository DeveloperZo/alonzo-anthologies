// OpenCode plugin (loaded from the config Studio generates): keeps secrets out of every shell the agent runs.
// OpenCode 1.19.6 builds a shell's environment as { ...process.env, ...<shell.env hook result> } for the bash tool,
// the session shell route and PTYs, so setting a variable to undefined here removes it from that child.
// Removed: OpenCode's own server password and config (which holds the memory key), and any variable whose name
// looks like a credential (KEY, TOKEN, SECRET, PASSWORD, CREDENTIAL). The OpenCode process itself keeps them.
const SECRET = /(^OPENCODE_SERVER_(PASSWORD|USERNAME)$|^OPENCODE_CONFIG_CONTENT$|KEY|TOKEN|SECRET|PASSW|CREDENTIAL)/i;
export const StudioScrubEnv = async () => ({
  'shell.env': async (_input, output) => {
    output.env = output.env || {};
    for (const k of Object.keys(process.env)) if (SECRET.test(k)) output.env[k] = undefined;
  },
});
