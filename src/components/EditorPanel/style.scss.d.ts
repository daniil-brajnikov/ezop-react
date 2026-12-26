declare namespace StyleScssModule {
  export interface IStyleScss {
    book: string;
    clip: string;
    content: string;
    editor: string;
    error: string;
    header: string;
    idle: string;
    panel: string;
    query: string;
    rail: string;
    status: string;
    success: string;
    text: string;
    toggle: string;
  }
}

declare const StyleScssModule: StyleScssModule.IStyleScss & {
  /** WARNING: Only available when `css-loader` is used without `style-loader` or `mini-css-extract-plugin` */
  locals: StyleScssModule.IStyleScss;
};

export = StyleScssModule;
