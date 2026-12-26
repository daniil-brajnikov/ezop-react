declare namespace StyleScssModule {
  export interface IStyleScss {
    article: string;
    contents: string;
    guide: string;
    help: string;
    helpStatus: string;
    logs: string;
    logsPanel: string;
    manual: string;
    panel: string;
    root: string;
    sectionPicker: string;
    status: string;
    trigger: string;
  }
}

declare const StyleScssModule: StyleScssModule.IStyleScss & {
  /** WARNING: Only available when `css-loader` is used without `style-loader` or `mini-css-extract-plugin` */
  locals: StyleScssModule.IStyleScss;
};

export = StyleScssModule;
