declare module 'plotly.js-dist-min' {
  const Plotly: {
    newPlot: (
      root: HTMLElement | string,
      data: Array<Record<string, unknown>>,
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>
    ) => Promise<HTMLElement>;
    react: (
      root: HTMLElement | string,
      data: Array<Record<string, unknown>>,
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>
    ) => Promise<HTMLElement>;
    purge: (root: HTMLElement | string) => void;
    toImage: (
      root: HTMLElement | { data: Array<Record<string, unknown>>; layout?: Record<string, unknown> },
      opts: { format: 'png' | 'svg' | 'jpeg' | 'webp'; width?: number; height?: number }
    ) => Promise<string>;
    downloadImage: (
      root: HTMLElement | string,
      opts: { format: 'png' | 'svg' | 'jpeg' | 'webp'; filename: string; width?: number; height?: number }
    ) => Promise<string>;
    Plots: {
      resize: (root: HTMLElement | string) => void;
    };
  };
  export default Plotly;
}
