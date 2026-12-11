import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { removeStoredYandexKeys } from "./data/legacyStorage";

removeStoredYandexKeys();

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
