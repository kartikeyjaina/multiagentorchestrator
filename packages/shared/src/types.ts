export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | { [key: string]: JsonValue } | JsonValue[];

export type Role = 'user' | 'admin' | 'researcher' | 'operator';
export type AgentKind = 'planner' | 'researcher' | 'critic' | 'synthesizer';
export type ResearchStatus = 'draft' | 'planning' | 'running' | 'critical_review' | 'synthesizing' | 'completed' | 'failed';
export type TaskStatus = 'queued' | 'running' | 'blocked' | 'complete' | 'failed';
export type MessageRole = 'user' | 'assistant';

export interface ResearchMessageRecord {
  id: string;
  researchId: string;
  userId: string;
  role: MessageRole;
  content: string;
  citations: JsonValue[];
  confidence: number;
  createdAt: Date;
}

export interface ResearchRecord {
  id: string;
  userId: string;
  query: string;
  status: ResearchStatus;
  graph: JsonValue;
  synthesis: string | null;
  citations: JsonValue[];
  tokenUsage: JsonValue;
  durationMs: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResearchTask {
  id: string;
  researchId: string;
  externalTaskId: string;
  title: string;
  description: string;
  agent: AgentKind;
  status: TaskStatus;
  priority: number;
  dependsOn: string[];
  progress: number;
  confidence: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AgentOutput {
  id: string;
  researchId: string;
  taskId: string;
  agent: AgentKind;
  output: string;
  citations: JsonValue[];
  confidence: number;
  createdAt: Date;
}

export interface Source {
  id: string;
  researchId: string;
  title: string;
  url: string;
  excerpt: string;
  publisher?: string;
  confidence: number;
  publishedAt?: Date;
  createdAt: Date;
}

export interface ResearchGraph {
  rootQuery: string;
  nodes: Array<{
    id: string;
    label: string;
    summary?: string;
    agent: AgentKind;
    status: TaskStatus;
    priority: number;
    dependsOn: string[];
    confidence: number;
  }>;
  edges: Array<{
    source: string;
    target: string;
    label?: string;
  }>;
}

export interface ResearchProgress {
  researchId: string;
  step: string;
  message: string;
  percent: number;
  timestamp: string;
  taskId?: string;
}

export interface CriticUpdate {
  researchId: string;
  taskId: string;
  verdict: 'pass' | 'fail';
  feedback: string;
  confidence: number;
  timestamp: string;
}

export interface ResearchComplete {
  researchId: string;
  synthesis: string;
  citations: JsonValue[];
  tokenUsage: JsonValue;
  durationMs: number;
  timestamp: string;
}
