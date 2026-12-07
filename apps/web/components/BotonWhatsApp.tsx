'use client';

/* Botón fijo para escribir al Banco por WhatsApp. Número oficial provisional: +591 64896535. */
const NUMERO = '59164896535';
const MENSAJE = 'Hola, quiero saber cómo ayudar al Banco de Alimentos de Bolivia.';

export function BotonWhatsApp() {
  return (
    <a
      className="boton-whatsapp"
      href={`https://wa.me/${NUMERO}?text=${encodeURIComponent(MENSAJE)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp al +591 64896535"
    >
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <path
          fill="currentColor"
          d="M16.04 3C9.4 3 4 8.36 4 14.97c0 2.11.56 4.17 1.62 5.99L4 29l8.25-1.6a12.1 12.1 0 0 0 3.79.61h.01C22.68 28.01 28 22.65 28 16.03 28 9.42 22.68 3 16.04 3Zm0 22.83h-.01a9.96 9.96 0 0 1-5.07-1.39l-.36-.21-4.9.95.98-4.75-.24-.38a9.84 9.84 0 0 1-1.52-5.08c0-5.49 4.5-9.96 10.04-9.96 5.53 0 9.86 4.73 9.86 10.21 0 5.49-4.33 10.61-8.78 10.61Zm5.5-7.43c-.3-.15-1.78-.87-2.06-.97-.28-.1-.48-.15-.68.15-.2.3-.78.97-.96 1.17-.18.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.49-.9-.79-1.5-1.77-1.67-2.07-.18-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.68-1.62-.93-2.22-.24-.58-.49-.5-.68-.51h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.62.72.23 1.37.2 1.88.12.57-.09 1.78-.72 2.03-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z"
        />
      </svg>
      <span className="boton-whatsapp-texto">Escríbenos</span>
    </a>
  );
}
