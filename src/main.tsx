import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { removeStoredYandexKeys } from "./data/legacyStorage";
import { captureYandexOAuthRedirect } from "./cloud/yandexCloud";

removeStoredYandexKeys();
captureYandexOAuthRedirect();

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
