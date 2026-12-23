/**
 * Configuración central de la agencia / plataforma de vuelos.
 * Modifica estos valores según tu marca y número de WhatsApp.
 */
const APP_CONFIG = {
  // Nombre de tu marca (se muestra en el encabezado, título y pie de página)
  brandName: "AeroViajes",
  brandSubtitle: "COLOMBIA",

  // IMPORTANTE: Reemplaza este número con tu WhatsApp real.
  // Formato: código de país + número, sin signos '+' ni espacios (ej: "573001234567")
  whatsappNumber: "573000000000",

  // Moneda principal
  currency: "COP",

  // Prefijo del código de reserva generado para WhatsApp
  reservationPrefix: "AV",

  // Mostrar aviso si el número de WhatsApp aún es el de ejemplo
  warnIfDefaultWhatsapp: true,
};
