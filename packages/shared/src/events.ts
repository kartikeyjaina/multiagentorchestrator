import { RESEARCH_EVENT_NAMES } from './constants';
import type { CriticUpdate, ResearchComplete, ResearchProgress } from './schemas';

export type ResearchEventName = (typeof RESEARCH_EVENT_NAMES)[number];

export type ResearchEventMap = {
  'research:started': {
    researchId: string;
    query: string;
  };
  'research:planning': ResearchProgress;
  'research:task-progress': ResearchProgress;
  'research:task-complete': ResearchProgress;
  'research:critic-update': CriticUpdate;
  'research:completed': ResearchComplete;
  'research:error': {
    researchId: string;
    message: string;
    timestamp: string;
  };
};
