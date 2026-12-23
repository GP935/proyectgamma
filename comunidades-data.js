/* Datos de la sección Comunidades. Cambiar un canal o un plan = editar este objeto; el diseño no cambia.
   SEGURIDAD: aquí NO van enlaces de invitación de grupos de pago. `joinUrl` queda vacío: lo entrega el backend a quien tenga acceso
   (tras la activación del plan). Solo los canales públicos y gratuitos podrían llevar enlace, y aun así se confirma antes.
   Sin cifras de miembros, sin "en línea ahora", sin actividad simulada. */
window.GAMMA_COMUNIDADES = {
  "version": 1,
  "planOrder": [
    "basic",
    "pro",
    "vip"
  ],
  "currentPlan": null,
  "planLabels": {
    "basic": "Básico",
    "pro": "Pro",
    "vip": "VIP"
  },
  "channels": [
    {
      "id": "tg-basic",
      "platform": "Telegram",
      "name": "Telegram Básico",
      "kind": "group",
      "minPlan": "basic",
      "delivery": "after-activation",
      "does": "Avisos de la academia, dudas generales y material introductorio.",
      "joinUrl": ""
    },
    {
      "id": "tg-pro",
      "platform": "Telegram",
      "name": "Telegram Pro",
      "kind": "group",
      "minPlan": "pro",
      "delivery": "after-activation",
      "does": "Debate de las clases, resolución de dudas entre alumnos y repaso de conceptos.",
      "joinUrl": ""
    },
    {
      "id": "tg-vip",
      "platform": "Telegram",
      "name": "Telegram VIP",
      "kind": "group",
      "minPlan": "vip",
      "delivery": "after-activation",
      "does": "Seguimiento ampliado de dudas y coordinación de las sesiones 1 a 1.",
      "joinUrl": ""
    },
    {
      "id": "discord",
      "platform": "Discord",
      "name": "Discord",
      "kind": "server",
      "minPlan": "basic",
      "delivery": "after-activation",
      "does": "Servidor con salas por tema. Tu rol según el plan abre salas distintas.",
      "roles": {
        "basic": "Salas generales",
        "pro": "Salas generales y de clases",
        "vip": "Todas las salas"
      },
      "joinUrl": ""
    },
    {
      "id": "whatsapp",
      "platform": "WhatsApp",
      "name": "WhatsApp · Soporte",
      "kind": "support",
      "minPlan": "basic",
      "delivery": "support",
      "does": "Atención uno a uno sobre pagos, accesos e incidencias. No es una comunidad abierta ni se da asesoramiento de inversión.",
      "joinUrl": ""
    }
  ],
  "support": {
    "schedule": "Horario por definir",
    "responseTime": "Tiempo de respuesta por definir",
    "for": [
      "Pagos y facturación",
      "Accesos a la plataforma y a los canales",
      "Incidencias técnicas"
    ],
    "notFor": [
      "Asesoramiento de inversión",
      "Opiniones sobre operaciones concretas"
    ]
  },
  "norms": [
    "Respeto entre todos los miembros.",
    "Sin spam ni publicidad.",
    "No compartir contenido de pago fuera de la academia.",
    "Contenido educativo: sin consejos de inversión ni promesas de resultados."
  ],
  "official": [
    {
      "platform": "Telegram",
      "handle": "por definir"
    },
    {
      "platform": "Discord",
      "handle": "por definir"
    },
    {
      "platform": "WhatsApp",
      "handle": "por definir"
    },
    {
      "platform": "Correo de soporte",
      "handle": "por definir"
    }
  ]
};
