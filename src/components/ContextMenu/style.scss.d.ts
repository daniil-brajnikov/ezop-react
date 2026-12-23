declare namespace StyleScssModule {
  export interface IStyleScss {
    body: string;
    checkActions: string;
    contextActions: string;
    panel: string;
    trigger: string;
  }
}

declare const StyleScssModule: StyleScssModule.IStyleScss & {
  /** WARNING: Only available when `css-loader` is used without `style-loader` or `mini-css-extract-plugin` */
  locals: StyleScssModule.IStyleScss;
};

export = StyleScssModule;
