export const config = {

  NOMBRE: "Asociación Ecovida Animal",
  WHATSAPP: import.meta.env.VITE_WHATSAPP ?? "",            // con 51 adelante, solo números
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
  YAPE_PLIN: "999999999",
  YAPE_TITULAR: "Nombre del titular",
  BANCO: "BCP",
  CUENTA: "000-00000000-0-00",
  CCI: "002-000-000000000000-00",
  CUENTA_TITULAR: "Asociación Ecovida Animal",
  DONACION_ESPECIE: ["Comida para perros y gatos", "Arena para gatos", "Mantas, camas y toallas", "Antipulgas y medicinas", "Correas y collares"],

  // ---- REDES (link completo, o vacío "") ----
  INSTAGRAM: "",
  FACEBOOK: "",
  TIKTOK: ""
};
