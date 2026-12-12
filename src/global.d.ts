export {};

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
  templates: string[];
  templateDescriptions?: Record<string, string>;
  llmChatUrl?: string;
}

interface TemplateResult {
  templates?: string[];
  descriptions?: Record<string, string>;
  error?: boolean;
}

declare global {
  interface Window {
    serverData: ServerData;
    templatesPromise?: Promise<TemplateResult>;
    loadTemplates?: () => Promise<TemplateResult>;
    retryTemplates?: () => void;
  }
}
