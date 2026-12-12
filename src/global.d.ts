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
  llmChatUrl?: string;
}

declare global {
  interface Window {
    serverData: ServerData;
    templatesPromise?: Promise<{ templates?: string[]; error?: boolean }>;
  }
}
