import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

// Disable React DevTools profiler in production to prevent memory issues
if (import.meta.env.PROD) {
  if (typeof window.__REACT_DEVTOOLS_GLOBAL_HOOK__ === "object") {
    for (let [key, value] of Object.entries(
      window.__REACT_DEVTOOLS_GLOBAL_HOOK__
    )) {
      window.__REACT_DEVTOOLS_GLOBAL_HOOK__[key] =
        typeof value === "function" ? () => {} : null;
    }
  }
}

createRoot(document.getElementById("root")).render(<App />);
