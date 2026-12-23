/* Triarc Global Academy · contenido de la página Método (datos, no diseño).
   Cambiar aquí módulos, mentores, pilares, planes y filas de la tabla; luego `node tools/build-metodo.mjs`
   regenera metodo.html. Precios y límites NO van aquí: se leen de plans-config.js.
   Sin promesas de resultados, sin cifras de éxito, sin lenguaje de señales o asesoría. Alias y datos: ejemplo. */
window.GAMMA_METODO = {
  version: 1,
  head: {
    label: "/ Método",
    title: "Tres módulos, tres mentores, un mismo recorrido.",
    lede: "Se aprende por niveles: primero a leer el gráfico, después a construir una lectura y por último a gestionar el riesgo y revisar tu proceso. Cada módulo lo imparte un mentor distinto.",
    note: "Contenido educativo. Aprender un método no garantiza resultados: operar conlleva riesgo."
  },
  modules: [
    { id: "fundamentos", order: 1, name: "Fundamentos", level: "Nivel inicial", mentor: "ancla", minPlan: "pro",
      accessNote: "La lógica básica de mercado y los glosarios también están en el plan Básico.",
      audience: "Quien empieza desde cero o quiere ordenar lo que ya ha visto por su cuenta.",
      works: ["Lectura de gráficos y velas", "Lógica básica de mercado", "Vocabulario y glosarios"],
      skill: { verb: "Analizar", text: "Leer un gráfico y describir con precisión lo que muestra." },
      pillars: [] },
    { id: "intermedio", order: 2, name: "Intermedio", level: "Nivel intermedio", mentor: "vertice", minPlan: "pro",
      audience: "Quien ya lee un gráfico y quiere construir lecturas con criterio propio.",
      works: ["Estructura de mercado", "Niveles y zonas", "Confluencia de condiciones"],
      skill: { verb: "Planificar", text: "Armar una lectura con argumentos y saber qué la invalidaría." },
      pillars: ["estructura", "niveles", "confluencia"] },
    { id: "avanzado", order: 3, name: "Avanzado", level: "Nivel avanzado", mentor: "cota", minPlan: "pro",
      audience: "Quien ya construye lecturas y quiere sostenerlas con reglas y revisión.",
      works: ["Gestión del riesgo", "Plan de trading", "Revisión de tu propio proceso"],
      skill: { verb: "Gestionar el riesgo", text: "Definir límites antes de actuar y revisar cómo decides." },
      pillars: ["riesgo"] }
  ],
  pillars: [
    { id: "estructura", name: "Estructura de mercado", short: "Cómo leer máximos, mínimos y cambios de dirección.", module: "intermedio" },
    { id: "niveles", name: "Niveles", short: "Dónde el precio ya reaccionó y por qué puede volver a hacerlo.", module: "intermedio" },
    { id: "confluencia", name: "Confluencia", short: "Cuándo varias condiciones independientes coinciden en la misma zona.", module: "intermedio" },
    { id: "riesgo", name: "Gestión del riesgo", short: "Cuánto se arriesga y en qué punto la idea deja de ser válida.", module: "avanzado" }
  ],
  mentors: [
    { id: "ancla", alias: "Ancla", specialty: "Lectura de gráficos", module: "fundamentos", avatar: "squares",
      line: "Explica el gráfico desde cero, sin atajos y con vocabulario claro." },
    { id: "vertice", alias: "Vértice", specialty: "Estructura y niveles", module: "intermedio", avatar: "steps",
      line: "Enseña a ordenar el precio en estructura, zonas y confluencia." },
    { id: "cota", alias: "Cota", specialty: "Riesgo y proceso", module: "avanzado", avatar: "hex",
      line: "Trabaja los límites, el plan y la revisión del proceso de análisis." }
  ],
  mentorsNote: "Alias y avatares gráficos de ejemplo. Los mentores se presentan sin rostro.",
  plansSection: {
    title: "Qué incluye cada plan",
    lede: "Los módulos son niveles de aprendizaje; los planes son el acceso. Así se combinan.",
    note: "Tabla de ejemplo, sujeta a cambios.",
    rowHeader: "Incluye",
    plans: ["basic", "pro", "vip"],
    features: [
      { label: "Glosarios y lógica básica de mercado", basic: true, pro: true, vip: true },
      { label: "Comunidad de estudio", basic: true, pro: true, vip: true },
      { label: "Clases en vivo grupales", basic: true, pro: true, vip: true },
      { label: "Los tres módulos con sus mentores", basic: false, pro: true, vip: true },
      { label: "Material grabado", basic: false, pro: true, vip: true },
      { label: "Bot asistente (checklist)", basic: false, pro: true, vip: true },
      { label: "Recursos y guías", basic: "Los de acceso libre", pro: "Los de plan Pro", vip: "Todos" },
      { label: "Clases diarias", basic: false, pro: false, vip: true },
      { label: "Corrección de tus análisis", basic: false, pro: false, vip: true },
      { label: "Revisión de tu proceso de análisis y operativa", detail: "Se revisa cómo analizas y decides. No indica qué comprar ni vender.", basic: false, pro: false, vip: true },
      { label: "Sesión 1 a 1 al mes", limit: "oneToOnePerMonth", basic: false, pro: false, vip: "Con límite" }
    ],
    ctaPlans: "Ver planes",
    ctaSample: "Clase de muestra"
  },
  labels: {
    module: "Módulo", audience: "Para quién", works: "Qué se trabaja", skill: "Habilidad que desarrollas",
    pillars: "Pilares que se trabajan", mentor: "Mentor", included: "Incluido", notIncluded: "No incluido",
    from: "Desde el plan", pillarsTitle: "Los cuatro pilares, módulo a módulo",
    pillarsLede: "Cada pilar se apoya en el anterior. Esta es la parte del recorrido donde se trabaja cada uno.",
    worksIn: "Se trabaja en", mentorsTitle: "Quién lo enseña", pathTitle: "El recorrido"
  },
  planNames: { basic: "Básico", pro: "Pro", vip: "VIP" }
};
