export interface DictionaryEntry {
  name: string;
  description: string;
}

interface Ontology {
  title: string;
  author: string;
  env: string;
  env_id: string;
  group_id: string;
  text: string;
  isDraft: boolean;
}

interface ServerData {
  curcnpt_id: string;
  env_id: string;
  group_id: string;
  ontology: Ontology;
  llmChatUrl?: string;
}

interface TemplateResult {
  templates?: DictionaryEntry[];
  error?: boolean;
}

declare global {
  interface Window {
    serverData: ServerData;
    templatesPromise?: Promise<TemplateResult>;
    loadTemplates?: () => Promise<TemplateResult>;
    refreshTemplates?: () => void;
    retryTemplates?: () => void;
  }
}
