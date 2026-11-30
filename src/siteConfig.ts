const env = (value: string | undefined) => (value ?? "").trim()

export const config = {

  NOMBRE: "Asociación Ecovida Animal",
  // Teléfonos y destinos de pago: variables de entorno de Cloudflare Pages (ver README). Vacío = oculto.
  WHATSAPP: env(import.meta.env.VITE_WHATSAPP),                    // adopciones, con 51 adelante
  WHATSAPP_VOLUNTARIADO: env(import.meta.env.VITE_WHATSAPP_VOLUNTARIADO),
  ZONA: "Lima, Perú",
  DESDE: "2019",                        // año en que empezaron (para "años rescatando")
  ADOPTADOS_ANTES: 0,                   // adopciones logradas ANTES de usar esta página

  // ---- NUESTRA HISTORIA (✏️ reemplaza por la historia real) ----
  HISTORIA: [
    "Ecovida Animal nació de un grupo de vecinos que no podía seguir viendo perritos y gatitos abandonados en las calles sin hacer nada.",
    "Empezamos rescatando a uno, luego a otro… y hoy somos una asociación que rescata, cura, esteriliza y busca hogares responsables para cada uno de ellos.",
    "No recibimos apoyo del Estado: todo lo hacemos gracias a voluntarios y a personas como tú que adoptan, donan o comparten."
  ],

  // ---- CÓMO ADOPTAR: requisitos ----
  REQUISITOS: [
    "Ser mayor de edad",
    "Llenar una pequeña entrevista",
    "Aceptar una visita o videollamada a tu hogar",
    "Comprometerte a esterilizarlo (si aún no lo está) y cuidarlo toda su vida"
  ],

  // ---- DONACIONES ----
  YAPE: env(import.meta.env.VITE_YAPE),
  PLIN: env(import.meta.env.VITE_PLIN),
  YAPE_TITULAR: env(import.meta.env.VITE_YAPE_TITULAR),
  QR_DONACION: env(import.meta.env.VITE_QR_DONACION),             // archivo estático en public/qr/
  BANCO: env(import.meta.env.VITE_BANCO),
  CUENTA: env(import.meta.env.VITE_CUENTA),
  CCI: env(import.meta.env.VITE_CCI),
  CUENTA_TITULAR: env(import.meta.env.VITE_CUENTA_TITULAR),
  DONACION_ESPECIE: ["Comida para perros y gatos", "Arena para gatos", "Mantas, camas y toallas", "Antipulgas y medicinas", "Correas y collares"],

  // ---- REDES (link completo, o vacío "") ----
  INSTAGRAM: "",
  FACEBOOK: "",
  TIKTOK: ""
};
