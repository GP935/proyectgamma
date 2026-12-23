/* Contenido de la biblioteca de clases. Añadir una clase = añadir un objeto en `lessons`; el diseño no cambia.
   DATOS DE EJEMPLO: educativos y genéricos. Sin enlaces públicos de video: `video.ref` es un identificador interno que
   resolverá el proveedor elegido (ver GAMMA_CLASES.providers) y que más adelante devolverá un enlace protegido por plan. */
window.GAMMA_CLASES = {
  version: 1,
  planOrder: ["basic", "pro", "vip"],
  /* Plan del alumno. null = sin cuenta (se trata como "basic"). Cuando exista la cuenta, rellenar desde el backend. */
  currentPlan: null,
  /* access de una lección o recurso: "sample" (abierta para todos) | "pro" | "vip" (plan mínimo).
     El plan Básico no incluye clases grabadas: solo ve las de muestra. */
  progress: { store: "local", key: "gamma.clases.progress.v1" },
  providers: { placeholder: { type: "poster" } },
  modules: [
    { id: "estructura", order: 1, title: "Estructura de mercado", kicker: "Módulo 01", thumb: "a",
      summary: "Cómo leer la dirección del precio antes de pensar en cualquier otra cosa." },
    { id: "niveles", order: 2, title: "Niveles y zonas", kicker: "Módulo 02", thumb: "b",
      summary: "Dónde reaccionó el precio y por qué esas zonas importan." },
    { id: "riesgo", order: 3, title: "Gestión del riesgo", kicker: "Módulo 03", thumb: "c",
      summary: "Definir qué puede salir mal antes de operar." }
  ],
  lessons: [
    { id: "estructura-1", module: "estructura", order: 1, title: "Qué es la estructura de mercado", durationSec: 540, access: "sample",
      description: "Introducción a máximos y mínimos y a cómo describen la dirección del precio. Contenido educativo con ejemplos ilustrativos.",
      video: { provider: "placeholder", ref: "est-1" },
      resources: [ { label: "Guía de términos", type: "PDF", href: "recursos.html#guia-terminos", access: "sample" } ] },
    { id: "estructura-2", module: "estructura", order: 2, title: "Tendencia y rango", durationSec: 720, access: "pro",
      description: "Diferencias entre un mercado con tendencia y uno lateral, y cómo reconocerlos en distintos marcos de tiempo.",
      video: { provider: "placeholder", ref: "est-2" },
      resources: [ { label: "Ficha de lectura de estructura", type: "PDF", href: "recursos.html#ficha-estructura", access: "pro" } ] },
    { id: "estructura-3", module: "estructura", order: 3, title: "Cambios de estructura", durationSec: 810, access: "pro",
      description: "Qué se considera un cambio de estructura y por qué conviene esperar confirmación.",
      video: { provider: "placeholder", ref: "est-3" }, resources: [] },
    { id: "niveles-1", module: "niveles", order: 1, title: "Soportes y resistencias", durationSec: 660, access: "pro",
      description: "Cómo marcar zonas donde el precio reaccionó más de una vez, sin sobrecargar el gráfico.",
      video: { provider: "placeholder", ref: "niv-1" },
      resources: [ { label: "Plantilla de marcado de niveles", type: "PDF", href: "recursos.html#plantilla-niveles", access: "vip" } ] },
    { id: "niveles-2", module: "niveles", order: 2, title: "Confluencia de zonas", durationSec: 900, access: "vip",
      description: "Cuándo dos referencias distintas coinciden en la misma zona y cómo ordenarlas por importancia.",
      video: { provider: "placeholder", ref: "niv-2" }, resources: [] },
    { id: "riesgo-1", module: "riesgo", order: 1, title: "Por qué definir la invalidación", durationSec: 480, access: "sample",
      description: "Qué es el punto de invalidación de una idea y por qué se define antes de operar.",
      video: { provider: "placeholder", ref: "rie-1" }, resources: [] },
    { id: "riesgo-2", module: "riesgo", order: 2, title: "Tamaño de posición y límites", durationSec: 750, access: "pro",
      description: "Cómo pensar en el riesgo por operación y por sesión. Ejemplo educativo, no es una recomendación.",
      video: { provider: "placeholder", ref: "rie-2" },
      resources: [ { label: "Hoja de registro de operaciones", type: "XLSX", href: "recursos.html#hoja-registro", access: "pro" } ] }
  ]
};
