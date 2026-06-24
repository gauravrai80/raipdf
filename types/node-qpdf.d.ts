declare module 'node-qpdf' {
  const qpdf: {
    encrypt: (
      inputPath: string,
      options: { password?: string; outputFilePath?: string },
      callback: (err: Error | null) => void
    ) => void;
    command?: string;
  };
  export default qpdf;
}
