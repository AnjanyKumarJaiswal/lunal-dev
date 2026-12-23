import { acpRegistry, antigravity } from './acp-registry.js'
import { claudeCode } from './definitions.js'
import { codex, copilot, cursor, gemini, goose, kimi, kiro, muse, opencode, pi, qwen } from './more.js'
import { listedModels } from './model-list.js'
import type { AgentDefinition } from './types.js'

/** Every supported agent. Adding one = write a definition and list it here. */
const agents: AgentDefinition[] = [
  claudeCode,
  codex,
  cursor,
  opencode,
  pi,
  muse,
  antigravity,
  gemini,
  copilot,
  qwen,
  goose,
  kimi,
  kiro,
  acpRegistry,
]

const byId = new Map(agents.map((agent) => [agent.info.id, agent]))

/** Each agent as the app shows it: with the shared model list's models where it has them. */
export const listAgents = () =>
  agents.map((agent) => {
    const models = listedModels(agent.info.id)
    return models ? { ...agent.info, models, modelsComplete: true } : agent.info
  })

export const getAgent = (id: string): AgentDefinition | undefined => byId.get(id)
