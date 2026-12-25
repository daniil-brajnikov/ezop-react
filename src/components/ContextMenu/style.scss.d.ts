declare namespace StyleScssModule {
  export interface IStyleScss {
    actionRow: string;
    body: string;
    panel: string;
    secondary: string;
    trigger: string;
  }
}

declare const StyleScssModule: StyleScssModule.IStyleScss & {
  /** WARNING: Only available when `css-loader` is used without `style-loader` or `mini-css-extract-plugin` */
  locals: StyleScssModule.IStyleScss;
};

export = StyleScssModule;
