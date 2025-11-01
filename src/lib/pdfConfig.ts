import * as pdfjsLib from "pdfjs-dist";

// Configure PDF.js worker once for the entire application
// This must be set before any PDF.js operations
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export { pdfjsLib };
