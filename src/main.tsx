import { createRoot } from "react-dom/client";
import "./lib/pdfConfig"; // Initialize PDF.js worker configuration
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
