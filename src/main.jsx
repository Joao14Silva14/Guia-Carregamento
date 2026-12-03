import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import Guia from "./Guia.jsx";
import pt from "./i18n/pt.json";
import "./index.css";

/* A página chega em português (a versão indexada). Se a pessoa escolheu outro idioma
   (?lang=xx ou escolha guardada), o guia muda depois de arrancar; cada idioma só é descarregado quando é preciso. */
const loadDict = (code) =>
  code === "pt" ? Promise.resolve(pt) : import(`./i18n/${code}.json`).then((m) => m.default || m);

const el = document.getElementById("root");
const app = (
  <React.StrictMode>
    <Guia initialLang="pt" initialDict={pt} ptDict={pt} loadDict={loadDict} initialPath={window.location.pathname} />
  </React.StrictMode>
);
// Site publicado: o HTML já vem do pré-render e só se ativa. Em «npm run dev» a página vem vazia e é desenhada aqui.
if (el.firstElementChild) hydrateRoot(el, app); else createRoot(el).render(app);
