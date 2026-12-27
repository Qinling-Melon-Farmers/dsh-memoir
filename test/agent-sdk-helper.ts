/** Let Cordis run service initialization through the public plugin lifecycle. */
import type { Context } from '@deepseek-ai/cordis'
import type { SessionId } from '@deepseek-ai/dsh-session'
import { AgentRegistry, type Agent } from '@deepseek-ai/dsh-agent'
import { AgentLoop } from '@deepseek-ai/dsh-agent-loop'
import { ToolRuntime } from '@deepseek-ai/dsh-tools'

export async function mountAgentRegistry(ctx: Context): Promise<void> {
  await ctx.plugin(AgentRegistry)
}

export async function mountNativeTools(ctx: Context): Promise<void> {
  await ctx.plugin(ToolRuntime)
  // rc5 executes tools itself and has no executor package. New SDKs require
  // the official plugin for both model-facing schemas and real execution.
  if ('setExecutor' in ctx.tools) {
    const nativeExecutorPackage = '@deepseek-ai/dsh-tool-executor-native'
    await ctx.plugin(await import(nativeExecutorPackage))
  } else if ('setRoot' in ctx.tools) {
    const nativeRegistryPackage = '@deepseek-ai/dsh-tool-registry-native'
    await ctx.plugin(await import(nativeRegistryPackage))
  }
}

interface TestAgentFactory {
  create(sessionId: SessionId, agentOptions: { provider?: string; model?: string }, meta?: { cwd: string }): Promise<Agent>
}

export async function mountAgentLoop(ctx: Context, maxParallelToolCalls?: number): Promise<TestAgentFactory> {
  await ctx.plugin(AgentLoop, { maxParallelToolCalls })
  // DSH 0.4.0 RC moved creation to the agent registry.
  const loop = ctx.agentLoop as AgentLoop & Partial<TestAgentFactory>
  if (typeof loop.create === 'function') return loop as TestAgentFactory
  return {
    async create(sessionId, agentOptions, meta) {
      const handle = await ctx.agents.create({ sessionId, agentOptions, meta })
      return handle.agent
    },
  }
}
