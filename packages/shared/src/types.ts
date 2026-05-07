export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | { [key: string]: JsonValue } | JsonValue[];

export type Role = 'user' | 'admin' | 'researcher' | 'operator';
export type AgentKind = 'planner' | 'researcher' | 'critic' | 'synthesizer';
export type ResearchStatus = 'draft' | 'planning' | 'running' | 'critical_review' | 'synthesizing' | 'completed' | 'failed';
export type TaskStatus = 'queued' | 'running' | 'blocked' | 'complete' | 'failed';
