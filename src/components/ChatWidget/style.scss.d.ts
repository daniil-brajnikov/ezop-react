declare namespace StyleScssModule {
  export interface IStyleScss {
    assistantMessage: string;
    close: string;
    closed: string;
    composer: string;
    error: string;
    header: string;
    hidden: string;
    launcher: string;
    messages: string;
    open: string;
    panel: string;
    picker: string;
    reference: string;
    typing: string;
    userMessage: string;
    welcome: string;
    widget: string;
  }
}

declare const StyleScssModule: StyleScssModule.IStyleScss & {
  /** WARNING: Only available when `css-loader` is used without `style-loader` or `mini-css-extract-plugin` */
  locals: StyleScssModule.IStyleScss;
};

export = StyleScssModule;
