declare module '@webscopeio/react-textarea-autocomplete' {
  import * as React from 'react';

  interface Trigger {
    dataProvider(token: string): string[];
    component: React.ComponentType<{ entity: string }>;
    output(item: string): string;
  }

  interface Props extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    loadingComponent: React.ComponentType;
    containerStyle?: React.CSSProperties;
    minChar?: number;
    trigger: { [character: string]: Trigger };
  }

  const ReactTextareaAutocomplete: React.ComponentType<Props>;
  export default ReactTextareaAutocomplete;
}
