declare namespace StyleScssModule {
  export interface IStyleScss {
    actions: string;
    closed: string;
    description: string;
    details: string;
    detailsClip: string;
    detailsContent: string;
    items: string;
    main: string;
    search: string;
    sourceFilter: string;
    sourceOptions: string;
    toolbar: string;
  }
}

declare const StyleScssModule: StyleScssModule.IStyleScss & {
  /** WARNING: Only available when `css-loader` is used without `style-loader` or `mini-css-extract-plugin` */
  locals: StyleScssModule.IStyleScss;
};

export = StyleScssModule;
