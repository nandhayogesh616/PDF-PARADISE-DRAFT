import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Splitter from "./pages/Splitter";
import Merger from "./pages/Merger";
import PDFToImages from "./pages/PDFToImages";
import ImageToPDF from "./pages/ImageToPDF";
import PageExtractor from "./pages/PageExtractor";
import Compressor from "./pages/Compressor";
import NotFound from "./pages/NotFound";

const App = () => (
  <TooltipProvider>
    <Toaster />
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/splitter" element={<Splitter />} />
        <Route path="/merger" element={<Merger />} />
        <Route path="/pdf-to-images" element={<PDFToImages />} />
        <Route path="/image-to-pdf" element={<ImageToPDF />} />
        <Route path="/page-extractor" element={<PageExtractor />} />
        <Route path="/compressor" element={<Compressor />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </TooltipProvider>
);

export default App;
