/* Triarc Global Academy · configuración de planes (datos, no diseño).
   Cambiar aquí nombres, precios, textos de acción y límites; `script.js` los aplica sobre el HTML
   (campos `data-plan-field` / `data-plan-limit`). Las listas de características viven en el HTML.
   Precio anual: dejar `annualEnabled:false` y `annual:""` hasta definirlo. No inventar descuentos. */
window.GAMMA_PLANS = {
  currency: "USD",
  periodLabel: "/ mes",
  annualEnabled: false,
  refundUrl: "legal.html#reembolsos",
  plans: {
    basic: { name: "Básico", amount: "Gratis", unit: "", annual: "", ctaLabel: "Empezar gratis", ctaUrl: "" },
    pro:   { name: "Pro",    amount: "50",     unit: "USD / mes", annual: "", ctaLabel: "Elegir Pro", ctaUrl: "" },
    vip:   { name: "VIP",    amount: "100",    unit: "USD / mes", annual: "", ctaLabel: "Elegir VIP", ctaUrl: "" }
  },
  limits: {
    oneToOnePerMonth: "1",
    botUsage: "por definir"
  }
};
