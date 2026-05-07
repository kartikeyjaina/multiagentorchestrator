import { z } from 'zod';
import { env } from '@deep/config';
import { OpenRouterProvider } from '@deep/ai';
import { ResearchOrchestrator } from '@deep/agents';
import { agentOutputRepository, researchRepository, researchTaskRepository, sourceRepository } from '@deep/db';
import { researchCreateSchema } from '../schemas/research.schema';
import { AppError } from '../utils/errors';
import { socketManager } from '../sockets';

const provider = new OpenRouterProvider({
  apiKey: env.OPENROUTER_API_KEY,
  model: env.OPENROUTER_MODEL,
  appName: 'Deep Research Platform',
  siteUrl: env.SERVER_URL,
});

const orchestrator = new ResearchOrchestrator(provider);

export const researchService = {
  async startResearch(userId: string, query: string, skipAgents = false) {
    const parsed = researchCreateSchema.parse({ query });
    const startedAt = Date.now();
    const created = await researchRepository.create({
      user: { connect: { id: userId } },
      query: parsed.query,
      status: 'planning',
      graph: { rootQuery: parsed.query, nodes: [], edges: [] },
      citations: [],
      tokenUsage: { input: 0, output: 0, total: 0 },
      durationMs: 0
    });

    socketManager.emit(created.id, 'research:started', { researchId: created.id, query: parsed.query });

    if (skipAgents) {
      return {
        research: created,
        plan: null,
        critique: null,
        synthesis: null,
      };
    }

    void (async () => {
      try {
        const result = await orchestrator.execute(
          { query: parsed.query },
          {
            onPlanning: async (message, percent) => {
              socketManager.emit(created.id, 'research:planning', {
                researchId: created.id,
                step: 'planning',
                message,
                percent,
                timestamp: new Date().toISOString()
              });
            },
            onTaskProgress: async (taskId, message, percent) => {
              socketManager.emit(created.id, 'research:task-progress', {
                researchId: created.id,
                taskId,
                step: 'execution',
                message,
                percent,
                timestamp: new Date().toISOString()
              });
            },
            onCritic: async (message) => {
              socketManager.emit(created.id, 'research:critic-update', {
                researchId: created.id,
                taskId: created.id,
                verdict: 'pass',
                feedback: message,
                confidence: 0.8,
                timestamp: new Date().toISOString()
              });
            }
          }
        );

        await researchTaskRepository.createMany(
          result.plan.graph.nodes.map((node) => ({
            researchId: created.id,
            externalTaskId: node.id,
            title: node.label,
            description: node.summary ?? node.label,
            agent: node.agent,
            status: node.status,
            priority: node.priority,
            dependsOn: node.dependsOn,
            progress: node.status === 'complete' ? 100 : 0,
            confidence: node.confidence
          }))
        );

        const tasks = await researchTaskRepository.findByResearchId(created.id);
        const taskIdMap = new Map((tasks as any[]).map((task: any) => [task.externalTaskId, task.id]));
        await Promise.all(
          result.findings.flatMap((finding) => {
            const taskId = taskIdMap.get(finding.taskId);
            if (!taskId) {
              return [];
            }

            return [
              agentOutputRepository.create({
                research: { connect: { id: created.id } } as any,
                task: { connect: { id: taskId } } as any,
                agent: 'researcher',
                output: `${finding.summary}\n\n${finding.details}`,
                citations: finding.citations as any,
                confidence: finding.confidence as any,
              } as any)
            ];
          })
        );

        await sourceRepository.createMany(
          (result.synthesis?.citations ?? []).map((source: any) => ({
            researchId: created.id,
            title: source.title,
            url: source.url,
            excerpt: source.excerpt,
            publisher: (source.publisher ?? null) as any,
            confidence: source.confidence,
            publishedAt: source.publishedAt ? new Date(source.publishedAt) : undefined,
          }) as any),
        );

        const tokenUsage = {
          input: parsed.query.length * 4,
          output: result.synthesis.report.length * 2,
          total: parsed.query.length * 4 + result.synthesis.report.length * 2
        };

        const updated = await researchRepository.updateSynthesis(
          created.id,
          result.synthesis.report,
          result.synthesis.citations,
          tokenUsage,
          Date.now() - startedAt
        );

        socketManager.emit(created.id, 'research:completed', {
          researchId: created.id,
          synthesis: result.synthesis.report,
          citations: result.synthesis.citations,
          durationMs: Date.now() - startedAt,
          tokenUsage,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        await researchRepository.updateStatus(created.id, 'failed');
        socketManager.emit(created.id, 'research:error', {
          researchId: created.id,
          message: error instanceof Error ? error.message : 'Research execution failed',
          timestamp: new Date().toISOString()
        });
      }
    })();

    return {
      research: created,
      plan: null,
      critique: null,
      synthesis: null
    };
  },

  async listResearches(userId: string) {
    return researchRepository.findByUserId(userId);
  },

  async getResearch(id: string, userId: string) {
    const research = await researchRepository.findById(id);
    if (!research || research.userId !== userId) {
      throw new AppError('Research not found', 404, 'RESEARCH_NOT_FOUND');
    }
    return research;
  }
};
