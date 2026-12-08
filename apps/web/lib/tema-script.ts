export const CLAVE_PREFERENCIAS = 'bab_preferencias';

/** Script que corre antes de pintar la página, para que el modo oscuro no parpadee en claro. */
export const SCRIPT_TEMA = `try{var p=JSON.parse(localStorage.getItem('${CLAVE_PREFERENCIAS}')||'{}');var t=p.tema||'claro';var o=t==='oscuro'||(t==='sistema'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.tema=o?'oscuro':'claro'}catch(e){}`;
