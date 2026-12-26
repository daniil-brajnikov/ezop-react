declare const ResizeObserver: {
  new (callback: () => void): {
    observe(target: Element): void;
    disconnect(): void;
  };
};
