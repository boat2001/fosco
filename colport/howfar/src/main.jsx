// import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { applyStoredBrand } from "./lib/theme";

// Colour the app before first paint: the last college's brand, else this deployment's.
applyStoredBrand(import.meta.env.VITE_BRAND_COLOR);

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(<App />);
