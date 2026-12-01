import type { MetadataRoute } from "next";

/** Permite instalar o Gastos na tela inicial (Android: "Ok Google, abrir Gastos"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gastos",
    short_name: "Gastos",
    description: "Entenda para onde vai o seu dinheiro.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#efeee9",
    theme_color: "#17171a",
    lang: "pt-BR",
    icons: [
      { src: "/app-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Registrar por voz",
        short_name: "Por voz",
        url: "/voz?ouvir=1",
        icons: [{ src: "/app-icon/96?mic=1", sizes: "96x96", type: "image/png" }],
      },
      { name: "Lançamentos", url: "/lancamentos", icons: [{ src: "/app-icon/96", sizes: "96x96", type: "image/png" }] },
    ],
  };
}
