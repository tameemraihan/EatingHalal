import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/standard.css";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { theme } from "./theme.js";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <App />
  </ThemeProvider>,
);
