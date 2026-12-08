import { codigoTotp } from '../src/common/totp';

const API = process.env.API_URL || 'http://localhost:3001/api';

let ok = 0;
let fallos = 0;
function check(nombre: string, condicion: boolean, detalle?: unknown) {
  if (condicion) {
    ok++;
    console.log(`  ✔ ${nombre}`);
  } else {
    fallos++;
    console.log(`  ✘ ${nombre}`, detalle ?? '');
  }
}

async function llamar(metodo: string, ruta: string, token?: string, body?: unknown) {
  const res = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const texto = await res.text();
  let data: any;
  try {
    data = JSON.parse(texto);
  } catch {
    data = texto;
  }
  return { status: res.status, data };
}

async function subir(token: string, nombre: string, mime: string, bytes: Buffer, tabla: string) {
  const form = new FormData();
  form.append('tabla', tabla);
  form.append('archivo', new Blob([new Uint8Array(bytes)], { type: mime }), nombre);
  const res = await fetch(`${API}/archivos`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

const VERSION_TERMINOS = '2026-12-08';
// Firma de prueba: una imagen PNG de 1×1
const FIRMA = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=';
const firmar = (version: string) => ({ version, nombreFirma: 'Persona de Prueba', documento: '1234567 CB', firma: FIRMA });

// Inicia sesión y acepta los términos vigentes (el sistema no deja trabajar sin aceptarlos).
const login = async (email: string, password: string) => {
  const token = (await llamar('POST', '/auth/login', undefined, { email, password })).data.access_token as string;
  await llamar('PATCH', '/auth/aceptar-terminos', token, firmar(VERSION_TERMINOS));
  return token;
};

async function main() {
  console.log(`Probando ${API}\n`);
  const hoy = new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10);

  const salud = await llamar('GET', '/salud');
  check('Chequeo de salud responde con la base conectada', salud.status === 200 && salud.data.baseDeDatos === true, salud.data);
  console.log('Base, usuarios y archivos');
  const r = await llamar('POST', '/auth/login', undefined, { email: 'admin@bab.bo', password: 'Admin123!' });
  check('Login devuelve un token', r.status === 200 && typeof r.data.access_token === 'string', r.data);
  const admin = r.data.access_token;
  check('El login avisa que faltan aceptar los términos', r.data.usuario?.terminosPendientes === true, r.data.usuario);
  check('Sin aceptar los términos no se puede trabajar → 403', (await llamar('GET', '/usuarios', admin)).status === 403);
  const terminosViejos = await llamar('PATCH', '/auth/aceptar-terminos', admin, firmar('2020-01-01'));
  check('Aceptar una versión vieja de los términos: rechazado', terminosViejos.status === 400, terminosViejos.data);
  const sinFirma = await llamar('PATCH', '/auth/aceptar-terminos', admin, { version: VERSION_TERMINOS, nombreFirma: 'Persona de Prueba' });
  check('Aceptar los términos sin dibujar la firma: rechazado', sinFirma.status === 400, sinFirma.data);
  const firmaFalsa = await llamar('PATCH', '/auth/aceptar-terminos', admin, { ...firmar(VERSION_TERMINOS), firma: 'data:image/png;base64,QUJDRA==' });
  check('Una firma que no es PNG: rechazada', firmaFalsa.status === 400, firmaFalsa.data);
  const acepta = await llamar('PATCH', '/auth/aceptar-terminos', admin, firmar(VERSION_TERMINOS));
  check('Firmar y aceptar los términos vigentes', acepta.status === 200, acepta.data);
  const firmas = await llamar('GET', '/auth/firmas?q=Prueba', admin);
  check('El administrador ve quién firmó', firmas.status === 200 && firmas.data.total >= 1 && !('firma' in firmas.data.data[0]), firmas.data);
  const unaFirma = await llamar('GET', `/auth/firmas/${firmas.data.data?.[0]?._id}`, admin);
  check('El administrador ve la imagen de una firma', unaFirma.status === 200 && String(unaFirma.data.firma).startsWith('data:image/png'), unaFirma.status);
  check('La firma trae su código de verificación', /^[0-9A-F]{4}(-[0-9A-F]{4}){4}$/.test(String(unaFirma.data.codigo)), unaFirma.data.codigo);
  const miFirma = await llamar('GET', '/auth/mi-firma', admin);
  check('Cada cuenta puede bajar su propia firma', miFirma.status === 200 && miFirma.data.codigo === unaFirma.data.codigo, miFirma.status);
  check('Login con clave mala → 401', (await llamar('POST', '/auth/login', undefined, { email: 'admin@bab.bo', password: 'x' })).status === 401);
  check('Ruta protegida sin token → 401', (await llamar('GET', '/usuarios')).status === 401);
  const voluntario = await login('voluntario@bab.bo', 'Volun123!');
  check('Ruta de administrador con rol voluntario → 403', (await llamar('GET', '/usuarios', voluntario)).status === 403);
  check('Las firmas solo las ve el administrador → 403', (await llamar('GET', '/auth/firmas', voluntario)).status === 403);
  const roles = await llamar('GET', '/roles', admin);
  check('Existen los 5 roles', roles.data.total === 5, roles.data);
  const usuarios = await llamar('GET', '/usuarios?limit=50', admin);
  const rolesConUsuario = new Set(usuarios.data.data.map((u: any) => u.rolId?.nombre));
  check('Hay un usuario de prueba para cada rol', rolesConUsuario.size === 5, [...rolesConUsuario]);
  check('La contraseña nunca sale en las respuestas', !JSON.stringify(usuarios.data).includes('password'));

  const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
  const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
  const subidoPdf = await subir(admin, 'convenio.pdf', 'application/pdf', pdf, 'convenios');
  check('Se sube un PDF', subidoPdf.status === 201 && subidoPdf.data?.url, subidoPdf.data);
  const subidoFoto = await subir(voluntario, 'recepcion.png', 'image/png', png, 'donaciones');
  check('Se sube una foto', subidoFoto.status === 201 && subidoFoto.data?.tipo === 'imagen', subidoFoto.data);
  const exe = await subir(admin, 'virus.exe', 'application/octet-stream', Buffer.from('MZ'), 'aportes');
  check('Un .exe se rechaza con mensaje claro', exe.status === 400 && /no permitido/.test(exe.data?.message), exe.data);
  const grande = await subir(admin, 'grande.pdf', 'application/pdf', Buffer.alloc(11 * 1024 * 1024, 1), 'aportes');
  check('Un archivo de más de 10 MB se rechaza', grande.status === 413, grande.data);

  const org = await llamar('POST', '/organizaciones', admin, { nombre: 'Asilo Santa Ana', tipo: 'asilo', zona: 'Norte', personasAtendidas: 30 });
  check('Crear organización', org.status === 201, org.data);
  const des = await llamar('PATCH', `/organizaciones/${org.data._id}/desactivar`, admin);
  check('Desactivar organización (estado inactiva)', des.data.estado === 'inactiva', des.data);
  const bit = await llamar('GET', `/bitacora?tabla=organizaciones`, admin);
  const acciones = bit.data.data.map((b: any) => b.accion);
  check('Crear y desactivar dejan filas en la bitácora', acciones.includes('crear') && acciones.includes('desactivar'), acciones);
  const emer = await llamar('POST', '/emergencias', admin, { tipo: 'incendio', zona: 'Tunari', fecha: hoy, afectados: 80 });
  check('Crear emergencia', emer.status === 201, emer.data);
  const enDias = (n: number) => new Date(Date.now() - 4 * 3600000 + n * 86400000).toISOString().slice(0, 10);
  const emerFutura = await llamar('POST', '/emergencias', admin, { tipo: 'sequia', zona: 'Tiquipaya', fecha: enDias(2), afectados: 44 });
  check('Una emergencia puede registrarse hasta 2 días después de hoy', emerFutura.status === 201, emerFutura.data);
  const emerLejana = await llamar('POST', '/emergencias', admin, { tipo: 'sequia', zona: 'Tiquipaya', fecha: enDias(5), afectados: 44 });
  check('Una emergencia con fecha a más de 2 días se rechaza (400)', emerLejana.status === 400, emerLejana.data);

  console.log('\nDonantes y dinero');
  const tipos = ['empresa', 'institucion', 'persona'];
  const donantes: any[] = [];
  for (const tipo of tipos) {
    const d = await llamar('POST', '/donantes', admin, { tipo, nombre: `Donante prueba ${tipo}`, nitCi: `90000${tipos.indexOf(tipo)}1` });
    donantes.push(d.data);
    check(`Registrar donante tipo ${tipo}`, d.status === 201, d.data);
  }
  const dupNit = await llamar('POST', '/donantes', admin, { tipo: 'empresa', nombre: 'Otra empresa', nitCi: '900 0001' });
  check('Un donante con el mismo NIT/CI (aunque tenga espacios) se rechaza (409)', dupNit.status === 409, dupNit.data);
  const dupNombre = await llamar('POST', '/donantes', admin, { tipo: 'empresa', nombre: 'DONANTE  prueba Empresa' });
  check('Una empresa con el mismo nombre (sin importar mayúsculas) se rechaza (409)', dupNombre.status === 409, dupNombre.data);
  const productos = (await llamar('GET', '/productos?limit=50', admin)).data.data;
  const arroz = productos.find((p: any) => p.nombre === 'Arroz');
  const leche = productos.find((p: any) => p.nombre === 'Leche entera');
  const conv = await llamar('POST', '/convenios', admin, {
    donanteId: donantes[0]._id,
    productos: [{ productoId: arroz._id, cantidad: 100 }],
    frecuencia: 'mensual',
    vigencia: { desde: hoy, hasta: '2027-12-31' },
    archivoId: subidoPdf.data._id,
  });
  check('Convenio con su PDF', conv.status === 201 && conv.data.archivoId, conv.data);
  check('No se puede saltar el historial editando un convenio en el lugar',
    (await llamar('PATCH', `/convenios/${conv.data._id}`, admin, { frecuencia: 'semanal' })).status === 400);
  const v2 = await llamar('POST', `/convenios/${conv.data._id}/nueva-version`, admin, { frecuencia: 'quincenal' });
  const v1 = await llamar('GET', `/convenios/${conv.data._id}`, admin);
  check('Segunda versión (version 2) y la primera queda reemplazado', v2.data.version === 2 && v1.data.estado === 'reemplazado', { v2: v2.data, v1: v1.data?.estado });
  const comp = await subir(admin, 'comprobante.png', 'image/png', png, 'aportes');
  const aporte = await llamar('POST', '/aportes', admin, { donanteId: donantes[1]._id, monto: 1000, fecha: hoy, formaPago: 'transferencia', comprobanteId: comp.data._id });
  check('Aporte con comprobante', aporte.status === 201, aporte.data);
  await llamar('PATCH', `/archivos/${comp.data._id}`, admin, { registroId: aporte.data._id });
  const saldo1 = (await llamar('GET', '/aportes/saldo', admin)).data;
  check('GET /aportes/saldo muestra el saldo', typeof saldo1.saldo === 'number', saldo1);
  const prov = (await llamar('GET', '/proveedores', admin)).data.data[0];
  const factura = await subir(admin, 'factura.pdf', 'application/pdf', pdf, 'compras');
  const compra = await llamar('POST', '/compras', admin, {
    proveedorId: prov._id,
    items: [{ productoId: arroz._id, cantidad: 20, precioUnitario: 8.5 }],
    fecha: hoy,
    facturaId: factura.data._id,
  });
  const saldo2 = (await llamar('GET', '/aportes/saldo', admin)).data;
  check('Compra con factura descuenta el saldo (total calculado por la API)', compra.status === 201 && compra.data.total === 170 && saldo2.saldo === saldo1.saldo - 170, { compra: compra.data, saldo2 });
  const cara = await llamar('POST', '/compras', admin, { proveedorId: prov._id, items: [{ productoId: arroz._id, cantidad: 10000, precioUnitario: 10 }], fecha: hoy });
  check('Compra mayor al saldo se rechaza', cara.status === 400 && /saldo no alcanza/.test(cara.data.message), cara.data);
  const anular = await llamar('PATCH', `/aportes/${aporte.data._id}/desactivar`, admin);
  check('No se desactiva un aporte si el saldo quedaría negativo', anular.status === 400, anular.data);
  const aporteCero = await llamar('POST', '/aportes', admin, { donanteId: donantes[1]._id, monto: 0, fecha: hoy, formaPago: 'efectivo' });
  check('Un aporte de Bs 0 se rechaza', aporteCero.status === 400, aporteCero.data);

  console.log('\nBodega e inventario');
  check('Categorías, productos y ubicaciones cargados con el seed', productos.length >= 10);
  const ubic = (await llamar('GET', '/ubicaciones', admin)).data.data;
  const central = ubic.find((u: any) => u.nombre === 'Bodega Central');
  const quillacollo = ubic.find((u: any) => u.nombre === 'Bodega Quillacollo');
  const camara = ubic.find((u: any) => u.nombre === 'Cámara fría');
  const don1 = await llamar('POST', '/donaciones', voluntario, { donanteId: donantes[0]._id, punto: 'bodega', ubicacionId: central._id, fecha: hoy, estado: 'programada' });
  check('Registrar donación', don1.status === 201, don1.data);
  const sinTemp = await llamar('POST', `/donaciones/${don1.data._id}/recibir`, voluntario, {
    pesoKg: 20,
    lotes: [{ productoId: leche._id, cantidad: 20, vencimiento: '2027-01-15', ubicacionId: camara._id }],
  });
  check('Un producto frío sin temperatura de recepción: rechazado', sinTemp.status === 400 && /temperatura/i.test(sinTemp.data.message), sinTemp.data);
  const caliente = await llamar('POST', `/donaciones/${don1.data._id}/recibir`, voluntario, {
    pesoKg: 20,
    lotes: [{ productoId: leche._id, cantidad: 20, vencimiento: '2027-01-15', ubicacionId: camara._id, temperaturaRecepcion: 12 }],
  });
  check('Leche que llega a 12 °C (fuera de 0 a 5 °C): rechazada', caliente.status === 400, caliente.data);
  const rec1 = await llamar('POST', `/donaciones/${don1.data._id}/recibir`, voluntario, {
    pesoKg: 70,
    lotes: [
      { productoId: arroz._id, cantidad: 50, vencimiento: '2027-06-30' },
      { productoId: leche._id, cantidad: 20, vencimiento: '2027-01-15', ubicacionId: camara._id, temperaturaRecepcion: 4, loteFabricante: 'L2611A' },
    ],
    archivos: [subidoFoto.data._id],
  });
  check('Donación recibida con 2 lotes', rec1.status === 201 && rec1.data.lotes.length === 2 && rec1.data.donacion.estado === 'recibida', rec1.data);
  const don2 = await llamar('POST', '/donaciones', voluntario, { donanteId: donantes[2]._id, punto: 'recojo', ubicacionId: central._id, fecha: hoy });
  const sinPeso = await llamar('POST', `/donaciones/${don2.data._id}/recibir`, voluntario, { lotes: [{ productoId: arroz._id, cantidad: 10 }] });
  check('Recibir productos sin indicar el peso: rechazado', sinPeso.status === 400, sinPeso.data);
  const editarRecibida = await llamar('PATCH', `/donaciones/${don1.data._id}`, voluntario, { estado: 'anunciada' });
  check('Una donación ya recibida no se puede editar', editarRecibida.status === 400, editarRecibida.data);
  const creadaRecibida = await llamar('POST', '/donaciones', voluntario, { donanteId: donantes[0]._id, punto: 'bodega', ubicacionId: central._id, fecha: hoy, estado: 'recibida' });
  check('No se registra una donación como recibida sin pasar por la recepción', creadaRecibida.status === 400, creadaRecibida.data);
  const rec2 = await llamar('POST', `/donaciones/${don2.data._id}/recibir`, voluntario, {
    pesoKg: 12,
    lotes: [{ productoId: arroz._id, cantidad: 10 }],
    rechazos: [{ productoId: leche._id, cantidad: 5, motivo: 'Vencida', fotoId: subidoFoto.data._id }],
  });
  const lotesDon2 = (await llamar('GET', `/donaciones/${don2.data._id}/lotes`, admin)).data;
  check('Donación con productos rechazados: lo rechazado no entra al inventario', rec2.status === 201 && lotesDon2.length === 1 && rec2.data.donacion.rechazos.length === 1, { rec2: rec2.data, lotesDon2 });

  const loteArroz = rec1.data.lotes[0];
  const tras = await llamar('POST', '/movimientos', voluntario, { loteId: loteArroz._id, tipo: 'traslado', ubicacionDestinoId: quillacollo._id });
  check('Traslado cambia la ubicación del lote', tras.status === 201 && tras.data.lote.ubicacionId === quillacollo._id, tras.data);
  const merma = await llamar('POST', '/movimientos', voluntario, { loteId: loteArroz._id, tipo: 'merma', cantidad: 3, motivo: 'Bolsas rotas' });
  check('Merma resta del disponible (50 → 47)', merma.status === 201 && merma.data.lote.disponible === 47, merma.data);
  const sinMotivo = await llamar('POST', '/movimientos', voluntario, { loteId: loteArroz._id, tipo: 'merma', cantidad: 1 });
  check('Merma sin motivo se rechaza', sinMotivo.status === 400, sinMotivo.data);
  const negativo = await llamar('POST', '/movimientos', voluntario, { loteId: loteArroz._id, tipo: 'salida', cantidad: 999 });
  check('No se permite salida manual: solo mediante entrega registrada', negativo.status === 400, negativo.data);
  const mermaExcesiva = await llamar('POST', '/movimientos', voluntario, { loteId: loteArroz._id, tipo: 'merma', cantidad: 999, motivo: 'Error de conteo' });
  check('Una merma mayor al disponible se rechaza (nunca negativo)', mermaExcesiva.status === 400, mermaExcesiva.data);
  await llamar('POST', '/movimientos', admin, { loteId: loteArroz._id, tipo: 'ajuste', cantidad: -2, motivo: 'Conteo físico' });
  for (const l of [...rec1.data.lotes, ...lotesDon2]) {
    const v = (await llamar('GET', `/lotes/${l._id}/verificacion`, admin)).data;
    check(`Lote ${v.codigo}: disponible (${v.disponible}) cuadra con sus movimientos`, v.cuadra === true, v);
  }
  const hist = (await llamar('GET', `/lotes/${loteArroz._id}/historia`, admin)).data;
  check('Historia del lote: origen, movimientos y verificación', hist.origen?.tipo === 'donacion' && hist.origen.donante && hist.movimientos.length >= 3 && hist.cuadra === true, { origen: hist.origen, movs: hist.movimientos?.length });
  check('Movimientos no tienen PATCH', (await llamar('PATCH', `/movimientos/${merma.data.movimiento._id}`, admin, {})).status === 404);
  const stock = (await llamar('GET', '/lotes/stock', admin)).data;
  const stockArroz = stock.find((x: any) => x.nombre === 'Arroz');
  check('Stock por producto (arroz 45 + 10 = 55 kg)', stockArroz?.disponible === 55, stock);
  const filtrado = (await llamar('GET', `/donaciones?donanteId=${donantes[0]._id}`, admin)).data;
  check('Filtrar donaciones por donante', filtrado.total === 1, filtrado);
  const porDonante = (await llamar('GET', `/aportes?donanteId=${donantes[1]._id}`, admin)).data;
  check('Filtrar aportes por donante', porDonante.total === 1, porDonante);
  console.log('\nSolicitudes y entregas');
  const coord = await login('coordinador@bab.bo', 'Coord123!');
  const orgUser = await login('organizacion@bab.bo', 'Organ123!');
  const orgs = (await llamar('GET', '/organizaciones?limit=50', admin)).data.data;
  const pendienteOrg = orgs.find((o: any) => o.estado === 'pendiente');
  const noVerif = await llamar('POST', '/solicitudes', coord, { organizacionId: pendienteOrg._id, productos: [{ productoId: arroz._id, cantidad: 5 }] });
  check('Una organización no verificada no puede pedir', noVerif.status === 400, noVerif.data);
  const solOrg = await llamar('POST', '/solicitudes', orgUser, { productos: [{ productoId: arroz._id, cantidad: 20 }, { productoId: leche._id, cantidad: 5 }] });
  check('La organización crea su solicitud (queda pendiente)', solOrg.status === 201 && solOrg.data.estado === 'pendiente' && solOrg.data.organizacionId, solOrg.data);
  const misSol = (await llamar('GET', '/solicitudes', orgUser)).data;
  check('La organización solo ve sus solicitudes', misSol.data.every((x: any) => String(x.organizacionId?._id) === String(solOrg.data.organizacionId)), misSol);
  const antesAprobar = await llamar('POST', '/entregas', coord, { solicitudId: solOrg.data._id, recibidoPor: { nombre: 'Hna. Rosa' } });
  check('No se entrega una solicitud sin aprobar', antesAprobar.status === 400, antesAprobar.data);
  check('La organización no puede aprobar', (await llamar('PATCH', `/solicitudes/${solOrg.data._id}/aprobar`, orgUser)).status === 403);
  const apr = await llamar('PATCH', `/solicitudes/${solOrg.data._id}/aprobar`, coord);
  check('El coordinador aprueba', apr.data.estado === 'aprobada', apr.data);
  const stockAntes = (await llamar('GET', '/lotes/stock', admin)).data.find((x: any) => x.nombre === 'Arroz').disponible;
  const parcial = await llamar('POST', '/entregas', voluntario, {
    solicitudId: solOrg.data._id,
    items: [{ productoId: arroz._id, cantidad: 12 }],
    recibidoPor: { nombre: 'Hna. Rosa Choque', ci: '4567890' },
    personas: 45,
  });
  check('Entrega parcial: solicitud queda "parcial"', parcial.status === 201 && parcial.data.solicitud.estado === 'parcial', parcial.data);
  const stockDespues = (await llamar('GET', '/lotes/stock', admin)).data.find((x: any) => x.nombre === 'Arroz').disponible;
  check(`La entrega descuenta el stock de arroz (${stockAntes} → ${stockDespues})`, stockDespues === stockAntes - 12, { stockAntes, stockDespues });
  const demas = await llamar('POST', '/entregas', voluntario, { solicitudId: solOrg.data._id, items: [{ productoId: arroz._id, cantidad: 50 }], recibidoPor: { nombre: 'Hna. Rosa' } });
  check('No se entrega más de lo que falta en la solicitud', demas.status === 400, demas.data);
  const resto = await llamar('POST', '/entregas', voluntario, { solicitudId: solOrg.data._id, recibidoPor: { nombre: 'Hna. Rosa Choque' }, personas: 45 });
  check('Entregar el resto completa la solicitud ("entregada")', resto.status === 201 && resto.data.solicitud.estado === 'entregada', resto.data);
  for (const it of [...parcial.data.entrega.items, ...resto.data.entrega.items]) {
    const v = (await llamar('GET', `/lotes/${it.loteId}/verificacion`, admin)).data;
    check(`Lote ${v.codigo} sigue cuadrando después de la entrega`, v.cuadra === true, v);
  }
  const emerg = (await llamar('GET', '/emergencias?estado=activa', admin)).data.data[0];
  const solEm = await llamar('POST', '/solicitudes', coord, { emergenciaId: emerg._id, productos: [{ productoId: leche._id, cantidad: 9999 }] });
  check('Solicitud de emergencia queda con prioridad urgente', solEm.data.prioridad === 'urgente', solEm.data);
  await llamar('PATCH', `/solicitudes/${solEm.data._id}/aprobar`, coord);
  const sinStock = await llamar('POST', '/entregas', coord, { solicitudId: solEm.data._id, recibidoPor: { nombre: 'Defensa Civil' } });
  check('Sin stock suficiente se rechaza y no descuenta nada', sinStock.status === 400 && /stock/.test(sinStock.data.message), sinStock.data);
  const rech = await llamar('PATCH', `/solicitudes/${solEm.data._id}/rechazar`, coord, { motivo: 'Se atenderá con otra donación' });
  check('Rechazar una solicitud guarda el motivo', rech.data.estado === 'rechazada' && rech.data.motivoRechazo, rech.data);

  console.log('\nInformes');
  const infDon = (await llamar('GET', '/informes/donaciones', admin)).data;
  check('Informe de donaciones por donante', infDon.filas?.length >= 3 && infDon.totales.kg >= 70, infDon.totales);
  const infEnt = (await llamar('GET', '/informes/entregas', admin)).data;
  check('Informe de entregas por beneficiario (45 + 45 personas)', infEnt.filas?.[0]?.personas === 90, infEnt.filas);
  const kx = (await llamar('GET', `/informes/kardex?productoId=${arroz._id}`, admin)).data;
  check('Kardex del arroz: saldo final = stock actual', kx.totales.saldo === (await llamar('GET', '/lotes/stock', admin)).data.find((x: any) => x.nombre === 'Arroz').disponible, kx.totales);
  const csv = await fetch(`${API}/informes/inventario?formato=csv`, { headers: { Authorization: `Bearer ${admin}` } });
  const textoCsv = await csv.text();
  check('Inventario se descarga en CSV para Excel', csv.headers.get('content-type')?.includes('text/csv') === true && textoCsv.includes('Producto;Categoría'), textoCsv.slice(0, 80));
  check('Un voluntario no ve el informe de donaciones (403)', (await llamar('GET', '/informes/donaciones', voluntario)).status === 403);
  const alertas = (await llamar('GET', '/informes/alertas', admin)).data;
  check('Alertas del tablero y campaña de acopio con su meta', Array.isArray(alertas.alertas) && alertas.campanas?.[0]?.metaKg === 2000, alertas);
  const tend = (await llamar('GET', '/informes/tendencia', admin)).data;
  check('Tendencia de 6 meses con los kg del mes actual', tend.length === 6 && tend[5].kgRecibidos >= 70, tend);
  const delDia = (await llamar('GET', `/informes/entregas?desde=${hoy}&hasta=${hoy}`, admin)).data;
  check('Las entregas de hoy (hora de Bolivia) salen en el informe del día', delDia.totales?.entregas >= 2, delDia.totales);
  const ordenados = (await llamar('GET', '/productos?orden=nombre&dir=asc&limit=3', admin)).data.data.map((x: any) => x.nombre);
  check('Las listas se pueden ordenar por un campo', ordenados.join() === [...ordenados].sort((a, b) => a.localeCompare(b)).join() && ordenados[0] === 'Aceite vegetal', ordenados);
  check('Fecha inválida en un informe → 400', (await llamar('GET', '/informes/donaciones?desde=hola', admin)).status === 400);

  const resumen = (await llamar('GET', '/informes/resumen', admin)).data;
  check('Resumen del tablero', resumen.donaciones >= 2 && resumen.kgRecibidos >= 70, resumen);

  console.log('\nRoles y vistas propias');
  const donanteUser = await login('donante@bab.bo', 'Donan123!');
  check('Un donante no puede ver la lista de donantes (403)', (await llamar('GET', '/donantes', donanteUser)).status === 403);
  check('Una organización no puede ver aportes ni saldo (403)', (await llamar('GET', '/aportes/saldo', orgUser)).status === 403);
  check('Una organización no ve el resumen general del banco (403)', (await llamar('GET', '/informes/resumen', orgUser)).status === 403);
  check('Un voluntario no puede ver compras (403)', (await llamar('GET', '/compras', voluntario)).status === 403);
  const portalDon = await llamar('GET', '/mi/donante/resumen', donanteUser);
  check('Portal del donante: ve sus propias donaciones e impacto', portalDon.status === 200 && portalDon.data.donante.nombre === 'Diego Donante', portalDon.data);
  console.log('\nCertificados de reconocimiento');
  const certVol = await llamar('POST', '/certificados/mio', voluntario);
  check('El voluntario obtiene su certificado con código', [200, 201].includes(certVol.status) && /^BAB-[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(certVol.data.codigo), certVol.data);
  const certOtraVez = await llamar('POST', '/certificados/mio', voluntario);
  check('El mismo día no se emite un segundo certificado', certOtraVez.data.codigo === certVol.data.codigo, certOtraVez.data);
  const verif = await llamar('GET', `/certificados/verificar/${String(certVol.data.codigo).toLowerCase()}`);
  check('Cualquiera puede verificar el certificado por su código', verif.status === 200 && verif.data.valido === true && verif.data.nombre === certVol.data.nombre && !('email' in verif.data), verif.data);
  check('Un código inventado no es válido', (await llamar('GET', '/certificados/verificar/BAB-2222-2222-2222')).data.valido === false);
  const certDon = await llamar('POST', '/certificados/mio', donanteUser);
  check(
    'El donante obtiene su certificado solo si tiene donaciones recibidas',
    portalDon.data.recibidas + portalDon.data.aportes > 0 ? [200, 201].includes(certDon.status) : certDon.status === 400,
    certDon.data,
  );
  check('Una organización no recibe certificado de donante (403)', (await llamar('POST', '/certificados/mio', orgUser)).status === 403);
  const sinConsentimiento = await llamar('GET', '/certificados/reconocimientos');
  check('Sin consentimiento, el voluntario no aparece en la página pública', !sinConsentimiento.data.data.some((x: any) => x.nombre === certVol.data.nombre), sinConsentimiento.data);
  await llamar('PATCH', '/certificados/reconocimiento', voluntario, { publico: true });
  const conConsentimiento = await llamar('GET', '/certificados/reconocimientos');
  check('Con consentimiento aparece en la página pública', conConsentimiento.data.data.some((x: any) => x.nombre === certVol.data.nombre), conConsentimiento.data);
  await llamar('PATCH', '/certificados/reconocimiento', voluntario, { publico: false });
  check('Y puede quitarse cuando quiera', !(await llamar('GET', '/certificados/reconocimientos')).data.data.some((x: any) => x.nombre === certVol.data.nombre));
  check('Solo el administrador ve todos los certificados (403)', (await llamar('GET', '/certificados', voluntario)).status === 403);
  const puntos = await llamar('GET', '/mi/donante/puntos', donanteUser);
  check('El donante ve las bodegas y puntos de acopio donde puede entregar', puntos.status === 200 && puntos.data.some((x: any) => x._id === String(central._id)), puntos.data);
  const hoyBo = new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10);
  const anuncio = await llamar('POST', '/mi/donante/donaciones', donanteUser, { punto: 'bodega', ubicacionId: central._id, fecha: hoyBo, pesoKg: 12, observaciones: '6 bolsas de arroz' });
  check('El donante anuncia una donación con un botón y queda anunciada a su nombre', anuncio.status === 201 && anuncio.data.estado === 'anunciada', anuncio.data);
  const anuncioViejo = await llamar('POST', '/mi/donante/donaciones', donanteUser, { punto: 'bodega', ubicacionId: central._id, fecha: '2020-01-01', observaciones: 'arroz' });
  check('El donante no puede anunciar una donación con fecha pasada (400)', anuncioViejo.status === 400, anuncioViejo.data);
  check('El donante debe decir qué va a donar (400)', (await llamar('POST', '/mi/donante/donaciones', donanteUser, { punto: 'bodega', ubicacionId: central._id, fecha: hoyBo, observaciones: '' })).status === 400);
  check('Una organización no puede anunciar donaciones (403)', (await llamar('POST', '/mi/donante/donaciones', orgUser, { punto: 'bodega', ubicacionId: central._id, fecha: hoyBo, observaciones: 'x' })).status === 403);
  const portalOrg = await llamar('GET', '/mi/organizacion/resumen', orgUser);
  check('Portal de la organización: ve sus entregas y personas beneficiadas', portalOrg.status === 200 && portalOrg.data.personasBeneficiadas === 90, portalOrg.data);
  const entOrg = await llamar('GET', '/mi/organizacion/entregas', orgUser);
  check('La organización ve el detalle de sus entregas', entOrg.status === 200 && entOrg.data.length === 2, entOrg.data);
  check('Un donante no entra al portal de organizaciones (403)', (await llamar('GET', '/mi/organizacion/resumen', donanteUser)).status === 403);
  const solAjena = (await llamar('GET', '/solicitudes?limit=50', coord)).data.data.find((x: any) => x.emergenciaId);
  check('Una organización no puede ver la solicitud de otro (403)', (await llamar('GET', `/solicitudes/${solAjena._id}`, orgUser)).status === 403);

  console.log('\nDesactivar sin romper la trazabilidad');
  check('No se desactiva un lote con stock', (await llamar('PATCH', `/lotes/${rec1.data.lotes[1]._id}/desactivar`, admin)).status === 400);
  check('No se desactiva una donación que ya generó lotes', (await llamar('PATCH', `/donaciones/${don1.data._id}/desactivar`, admin)).status === 400);
  check('No se desactiva un producto con lotes con stock', (await llamar('PATCH', `/productos/${leche._id}/desactivar`, admin)).status === 400);
  check('No se desactiva una ubicación con lotes con stock', (await llamar('PATCH', `/ubicaciones/${camara._id}/desactivar`, admin)).status === 400);

  console.log('\nNormas de inocuidad');
  const lecheAmbiente = await llamar('POST', '/lotes', admin, { origen: { tipo: 'donacion', id: don1.data._id }, productoId: leche._id, ubicacionId: central._id, cantidad: 5 });
  check('Leche (requiere frío) en bodega a temperatura ambiente: rechazado', lecheAmbiente.status === 400 && /frío/.test(lecheAmbiente.data.message), lecheAmbiente.data);
  const vencido = await llamar('POST', '/lotes', admin, { origen: { tipo: 'donacion', id: don1.data._id }, productoId: arroz._id, ubicacionId: central._id, cantidad: 5, vencimiento: '2020-01-01' });
  check('Un producto vencido no entra como lote', vencido.status === 400 && /vencido/.test(vencido.data.message), vencido.data);
  const loteLeche = rec1.data.lotes[1];
  const trasladoMalo = await llamar('POST', '/movimientos', admin, { loteId: loteLeche._id, tipo: 'traslado', ubicacionDestinoId: quillacollo._id });
  check('No se puede trasladar leche a una bodega sin frío', trasladoMalo.status === 400, trasladoMalo.data);

  console.log('\nKilos, CO2 y aprovechamiento');
  const res2 = (await llamar('GET', '/informes/resumen', admin)).data;
  check('El resumen trae kg entregados, kg de merma y CO2 evitado', res2.kgEntregados > 0 && res2.kgMerma >= 3 && res2.co2EvitadoKg > 0, res2);
  const aprov = await llamar('GET', '/informes/aprovechamiento', admin);
  check('Informe de aprovechamiento (recibido = entregado + merma + en bodega)', aprov.status === 200 && aprov.data.totales?.kgDonados > 0 && aprov.data.totales.kgEntregados > 0, aprov.data?.totales);
  const benef = await llamar('GET', '/informes/beneficiarios', admin);
  check('Informe de beneficiarios por organización', benef.status === 200 && Array.isArray(benef.data.filas), benef.data);
  const prodSinPeso = await llamar('POST', '/productos', admin, { nombre: 'Galletas prueba', categoriaId: arroz.categoriaId?._id ?? arroz.categoriaId, unidad: 'paquete' });
  check('Un producto por paquete sin peso en kg: rechazado', prodSinPeso.status === 400, prodSinPeso.data);

  console.log('\nEtiqueta QR del lote');
  const porCodigo = await llamar('GET', `/lotes/codigo/${encodeURIComponent('BAB-LOTE:' + loteLeche.codigo)}`, voluntario);
  check('Escanear el QR (BAB-LOTE:código) encuentra el lote', porCodigo.status === 200 && porCodigo.data._id === loteLeche._id, porCodigo.data);

  console.log('\nRetiro de producto (recall)');
  const previa = await llamar('GET', `/retiros/vista-previa?productoId=${leche._id}&loteFabricante=l2611a`, coord);
  check('Vista previa del retiro: lotes y organizaciones que recibieron', previa.status === 200 && previa.data.lotes.length >= 1 && previa.data.entregas.length >= 1, previa.data);
  const retiro = await llamar('POST', '/retiros', coord, { productoId: leche._id, loteFabricante: 'L2611A', motivo: 'Aviso del fabricante por posible contaminación', origenAviso: 'fabricante' });
  check('Crear el retiro retiene los lotes', retiro.status === 201 && retiro.data.lotes?.length >= 1, retiro.data);
  const loteRet = (await llamar('GET', `/lotes/${loteLeche._id}`, admin)).data;
  check('El lote queda retenido', loteRet.retenido === true, loteRet);
  const salidaRet = await llamar('POST', '/movimientos', voluntario, { loteId: loteLeche._id, tipo: 'salida', cantidad: 1 });
  check('Un lote retenido no puede salir', salidaRet.status === 400, salidaRet.data);
  const cerrarAntes = await llamar('PATCH', `/retiros/${retiro.data._id}/cerrar`, coord, { cierre: 'merma' });
  check('No se cierra el retiro sin avisar a las organizaciones', cerrarAntes.status === 400, cerrarAntes.data);
  for (const e of retiro.data.entregas ?? []) await llamar('PATCH', `/retiros/${retiro.data._id}/entregas/${e.entregaId}/avisada`, coord, { nota: 'Avisado por teléfono' });
  const cerrado = await llamar('PATCH', `/retiros/${retiro.data._id}/cerrar`, coord, { cierre: 'merma', observaciones: 'Se desechó' });
  check('Cerrar el retiro con merma', cerrado.status === 200 && cerrado.data.estado === 'cerrado', cerrado.data);
  const vRet = (await llamar('GET', `/lotes/${loteLeche._id}/verificacion`, admin)).data;
  check('Después del retiro el lote queda en 0 y cuadra', vRet.disponible === 0 && vRet.cuadra === true, vRet);
  const avisosOrg = (await llamar('GET', '/avisos/mios', orgUser)).data;
  check('La organización recibió el aviso del retiro', JSON.stringify(avisosOrg).includes('etiro'), avisosOrg);

  console.log('\nConstancias de donación (DS 24051)');
  const constEsp = await llamar('POST', '/constancias', admin, { tipo: 'especie', origenId: don1.data._id });
  check('Constancia de donación en especie con valor en Bs', constEsp.status === 201 && constEsp.data.valorTotal > 0 && /bolivianos/i.test(constEsp.data.valorLiteral) && /^CD-\d{4}-\d{5}$/.test(constEsp.data.codigo), constEsp.data);
  const constOtra = await llamar('POST', '/constancias', admin, { tipo: 'especie', origenId: don1.data._id });
  check('Pedir otra vez la constancia de la misma donación devuelve la misma (no duplica el número)', constOtra.data?._id === constEsp.data._id, constOtra.data);
  const constNoRec = await llamar('POST', '/constancias', admin, { tipo: 'especie', origenId: anuncio.data._id });
  check('Una donación no recibida no tiene constancia', constNoRec.status === 400, constNoRec.data);
  const constDin = await llamar('POST', '/constancias', admin, { tipo: 'dinero', origenId: aporte.data._id });
  check('Constancia de aporte en dinero', constDin.status === 201 && constDin.data.valorTotal === 1000, constDin.data);
  check('Un voluntario no emite constancias (403)', (await llamar('POST', '/constancias', voluntario, { tipo: 'dinero', origenId: aporte.data._id })).status === 403);

  console.log('\nCadena de frío');
  const t1 = await llamar('POST', '/temperaturas', voluntario, { ubicacionId: camara._id, valor: 3.5 });
  check('Registrar la temperatura de la cámara fría', t1.status === 201 && t1.data.fueraDeRango === false, t1.data);
  const t2 = await llamar('POST', '/temperaturas', voluntario, { ubicacionId: camara._id, valor: 9 });
  check('Temperatura fuera de rango sin decir qué se hizo: rechazada', t2.status === 400, t2.data);
  const t3 = await llamar('POST', '/temperaturas', voluntario, { ubicacionId: camara._id, valor: 9, accion: 'Se cerró bien la puerta y se revisó en 30 min' });
  check('Temperatura fuera de rango con acción queda marcada', t3.status === 201 && t3.data.fueraDeRango === true, t3.data);
  check('Una bodega sin frío no lleva registro de temperatura', (await llamar('POST', '/temperaturas', voluntario, { ubicacionId: central._id, valor: 20 })).status === 400);

  console.log('\nMonitoreo de organizaciones');
  const todo = { almacenSeguro: true, frioControlado: true, primeroEnVencer: true, registrosAlDia: true, personaCapacitada: true, sinCobro: true, sinDiscriminacion: true, avisosRetiro: true };
  const cobra = await llamar('POST', '/visitas', coord, { organizacionId: pendienteOrg._id, fecha: hoy, lista: { ...todo, sinCobro: false }, resultado: 'aprobada' });
  check('No se aprueba una organización que cobra los alimentos', cobra.status === 400, cobra.data);
  const obsSin = await llamar('POST', '/visitas', coord, { organizacionId: pendienteOrg._id, fecha: hoy, lista: todo, resultado: 'observada' });
  check('Una visita observada debe decir qué corregir', obsSin.status === 400, obsSin.data);
  const visita = await llamar('POST', '/visitas', coord, { organizacionId: pendienteOrg._id, fecha: hoy, lista: todo, resultado: 'aprobada' });
  const orgVisitada = (await llamar('GET', `/organizaciones/${pendienteOrg._id}`, admin)).data;
  check('Visita aprobada: la organización queda verificada con próxima visita', visita.status === 201 && orgVisitada.estado === 'verificada' && orgVisitada.proximaVisita, orgVisitada);

  console.log('\nReporte mensual de la organización');
  const mesPasado = new Date(Date.now() - 4 * 3600000);
  mesPasado.setUTCDate(1);
  mesPasado.setUTCMonth(mesPasado.getUTCMonth() - 1);
  const mes = mesPasado.toISOString().slice(0, 7);
  const repMalo = await llamar('POST', '/mi/organizacion/reportes', orgUser, { mes, personas: 10, ninos: 8, adolescentes: 8 });
  check('Un reporte donde las edades suman más que las personas: rechazado', repMalo.status === 400, repMalo.data);
  const rep = await llamar('POST', '/mi/organizacion/reportes', orgUser, { mes, personas: 48, ninos: 20, adultos: 20, adultosMayores: 8, raciones: 900 });
  check('La organización informa las personas atendidas del mes', rep.status === 201 || rep.status === 200, rep.data);
  const repFuturo = await llamar('POST', '/mi/organizacion/reportes', orgUser, { mes: '2099-01', personas: 1 });
  check('No se informa un mes que no pasó', repFuturo.status === 400, repFuturo.data);
  const benef2 = (await llamar('GET', '/informes/beneficiarios', admin)).data;
  check('El informe de beneficiarios usa el reporte mensual', benef2.totales?.personasUltimoMes >= 48, benef2);

  console.log('\nAvisos, agenda y bitácora');
  const avisosCoord = await llamar('GET', '/avisos/mios', coord);
  check('El coordinador tiene avisos (solicitudes nuevas, temperatura)', avisosCoord.status === 200 && avisosCoord.data.noLeidos >= 1, avisosCoord.data);
  check('Marcar todos los avisos como leídos', (await llamar('PATCH', '/avisos/leer-todos', coord)).status === 200);
  const volPerfil = (await llamar('GET', '/auth/perfil', voluntario)).data;
  const conRecojo = await llamar('POST', '/donaciones', coord, {
    donanteId: donantes[0]._id, punto: 'recojo', ubicacionId: central._id, fecha: enDias(1), estado: 'programada',
    recojoFecha: enDias(1), recojoHora: '09:30', recojoDireccion: 'Av. América #123', recojoResponsableId: volPerfil.sub,
  });
  check('Programar un recojo con hora, dirección y responsable', conRecojo.status === 201, conRecojo.data);
  const agenda = await llamar('GET', `/donaciones/agenda?desde=${hoy}&hasta=${enDias(7)}`, coord);
  check('La agenda de recojos muestra el recojo programado', agenda.status === 200 && JSON.stringify(agenda.data).includes(conRecojo.data._id), agenda.data);
  const malaHora = await llamar('POST', '/donaciones', coord, { donanteId: donantes[0]._id, punto: 'recojo', ubicacionId: central._id, fecha: hoy, recojoHora: '25:00' });
  check('Una hora de recojo inválida se rechaza', malaHora.status === 400, malaHora.data);
  await llamar('PATCH', `/organizaciones/${org.data._id}`, admin, { zona: 'Norte alto' });
  const bitCambio = (await llamar('GET', `/bitacora?tabla=organizaciones&registroId=${org.data._id}`, admin)).data.data;
  const editar = bitCambio.find((b: any) => b.accion === 'editar');
  check('La bitácora guarda el antes y el después del cambio', editar?.cambios?.some((c: any) => c.campo === 'zona' && c.antes === 'Norte' && c.despues === 'Norte alto'), editar);
  check('La bitácora guarda la IP', typeof editar?.ip === 'string' && editar.ip.length > 0, editar);

  console.log('\nTareas automáticas');
  const tareas = await llamar('POST', '/tareas/ejecutar', admin);
  check('Las tareas diarias (vencimientos, visitas, reportes, retención) se ejecutan', tareas.status === 201 || tareas.status === 200, tareas.data);
  check('Solo el administrador ejecuta las tareas (403)', (await llamar('POST', '/tareas/ejecutar', coord)).status === 403);

  console.log('\nCuentas y privacidad');
  const sinConsent = await llamar('POST', '/auth/registro', undefined, { nombre: 'Prueba', email: 'nuevo@bab.bo', password: 'Clave2026', rol: 'donante' });
  check('Registro sin aceptar el aviso de privacidad: rechazado', sinConsent.status === 400, sinConsent.data);
  const sinTerminos = await llamar('POST', '/auth/registro', undefined, { nombre: 'Prueba', email: 'nuevo@bab.bo', password: 'Clave2026', rol: 'donante', aceptaPrivacidad: true });
  check('Registro sin aceptar los términos y condiciones: rechazado', sinTerminos.status === 400, sinTerminos.data);
  const claveDebil = await llamar('POST', '/auth/registro', undefined, { nombre: 'Prueba', email: 'nuevo@bab.bo', password: '123456', rol: 'donante', aceptaPrivacidad: true, aceptaTerminos: true });
  check('Contraseña débil (solo números): rechazada', claveDebil.status === 400, claveDebil.data);
  const reg = await llamar('POST', '/auth/registro', undefined, { nombre: 'Panadería Prueba', email: 'nuevo@bab.bo', password: 'Clave2026', rol: 'donante', aceptaPrivacidad: true, aceptaTerminos: true });
  check('Registro con consentimiento: queda pendiente', reg.status === 201 && reg.data.usuario.estado === 'pendiente', reg.data);
  const adminId = (await llamar('GET', '/auth/perfil', admin)).data.sub;
  check('El administrador no puede desactivarse a sí mismo', (await llamar('PATCH', `/usuarios/${adminId}/desactivar`, admin)).status === 400);
  const volId = (await llamar('GET', '/auth/perfil', voluntario)).data.sub;
  await llamar('PATCH', `/usuarios/${volId}/desactivar`, admin);
  check('Al desactivar un usuario, su sesión se corta de inmediato (401)', (await llamar('GET', '/donaciones', voluntario)).status === 401);
  await llamar('PATCH', `/usuarios/${volId}`, admin, { estado: 'activo' });
  const cc = await llamar('PATCH', '/auth/cambiar-clave', coord, { actual: 'Coord123!', nueva: 'Coord2026nueva' });
  check('Cambiar la propia contraseña', cc.status === 200, cc.data);
  await llamar('PATCH', '/auth/cambiar-clave', coord, { actual: 'Coord2026nueva', nueva: 'Coord123!' });

  console.log('\nIntegridad de los datos (referencias y reglas)');
  const idFalso = '64b000000000000000000000';
  const catsI = (await llamar('GET', '/categorias?limit=5', admin)).data.data;
  const catDup = await llamar('POST', '/categorias', admin, { nombre: catsI[0].nombre });
  check('Una categoría con nombre repetido: 409 (no 500)', catDup.status === 409, catDup);
  const prodSinCat = await llamar('POST', '/productos', admin, { nombre: 'Fideo', categoriaId: idFalso, unidad: 'kg' });
  check('Un producto con una categoría que no existe: 400', prodSinCat.status === 400, prodSinCat.data);
  const ubisI = (await llamar('GET', '/ubicaciones?limit=50', admin)).data.data;
  const bodegaI = ubisI.find((u: any) => u.tipo === 'bodega' && u.activo);
  const donSinDonante = await llamar('POST', '/donaciones', coord, { donanteId: idFalso, punto: 'bodega', ubicacionId: bodegaI._id, fecha: hoy });
  check('Una donación de un donante que no existe: 400', donSinDonante.status === 400, donSinDonante.data);
  const orgsI = (await llamar('GET', '/organizaciones?limit=50', admin)).data.data;
  const orgVerif = orgsI.find((o: any) => o.estado === 'verificada');
  const solSinProd = await llamar('POST', '/solicitudes', coord, { organizacionId: orgVerif._id, productos: [{ productoId: idFalso, cantidad: 2 }] });
  check('Una solicitud con un producto que no existe: 400', solSinProd.status === 400, solSinProd.data);
  const usrSinRol = await llamar('POST', '/usuarios', admin, { nombre: 'Sin Rol', email: 'sinrol@bab.bo', password: 'Abcdef12!', rolId: idFalso });
  check('Un usuario con un rol que no existe: 400', usrSinRol.status === 400, usrSinRol.data);
  const prodsI = (await llamar('GET', '/productos?limit=50&activo=true', admin)).data.data;
  const emerI = await llamar('POST', '/emergencias', coord, { tipo: 'incendio', zona: 'Pairumani', fecha: hoy, afectados: 10 });
  await llamar('POST', '/solicitudes', coord, { emergenciaId: emerI.data._id, productos: [{ productoId: prodsI[0]._id, cantidad: 1 }] });
  const cierre = await llamar('PATCH', `/emergencias/${emerI.data._id}/desactivar`, coord);
  check('No se cierra una emergencia con solicitudes en curso: 400', cierre.status === 400, cierre.data);
  const donanteI = (await llamar('GET', '/donantes?limit=5', admin)).data.data[0];
  const donDesac = await llamar('POST', '/donaciones', coord, { donanteId: donanteI._id, punto: 'bodega', ubicacionId: bodegaI._id, fecha: hoy });
  await llamar('PATCH', `/donaciones/${donDesac.data._id}/desactivar`, coord);
  const recDesac = await llamar('POST', `/donaciones/${donDesac.data._id}/recibir`, coord, { lotes: [{ productoId: prodsI[0]._id, cantidad: 1 }], pesoKg: 1 });
  check('Una donación desactivada no se puede recibir: 400', recDesac.status === 400, recDesac.data);
  const entFutura = await llamar('POST', '/entregas', coord, { solicitudId: idFalso, fecha: enDias(3), recibidoPor: { nombre: 'Persona X' } });
  check('Una entrega con fecha futura: 400', entFutura.status === 400, entFutura.data);
  const rolDonante = (await llamar('GET', '/roles', admin)).data.data.find((x: any) => x.nombre === 'donante');
  await llamar('POST', '/usuarios', admin, { nombre: 'Donante Nuevo', email: 'donante.nuevo@bab.bo', password: 'Donan123!', rolId: rolDonante._id, estado: 'activo' });
  const nuevoDonante = await login('donante.nuevo@bab.bo', 'Donan123!');
  const enParalelo = await Promise.all(
    ['/mi/donante/resumen', '/mi/donante/donaciones', '/mi/donante/aportes', '/mi/donante/convenios'].map((r) => llamar('GET', r, nuevoDonante)),
  );
  const fichas = await llamar('GET', '/donantes?q=Donante%20Nuevo', admin);
  check(
    'El portal pedido 4 veces a la vez crea un solo donante para la cuenta',
    enParalelo.every((x) => x.status === 200) && fichas.data.total === 1,
    { estados: enParalelo.map((x) => x.status), donantes: fichas.data.total },
  );
  console.log('\nRecuperar contraseña y verificación en dos pasos');
  const olv = await llamar('POST', '/auth/olvide', undefined, { email: 'no-existe@bab.bo' });
  check('"Olvidé mi contraseña" no revela si el email existe', olv.status === 200 || olv.status === 201, olv.data);
  const donId = (await llamar('GET', '/auth/perfil', donanteUser)).data.sub;
  const enlace = await llamar('POST', `/auth/usuarios/${donId}/enlace-restablecer`, admin);
  check('El administrador genera un enlace para cambiar la contraseña', (enlace.status === 201 || enlace.status === 200) && /restablecer\?token=/.test(enlace.data.enlace), enlace.data);
  const token = new URL(enlace.data.enlace).searchParams.get('token');
  const rest = await llamar('POST', '/auth/restablecer', undefined, { token, nueva: 'Donan2026nueva' });
  check('Con el enlace se pone una contraseña nueva', rest.status === 201 || rest.status === 200, rest.data);
  check('El enlace sirve una sola vez', (await llamar('POST', '/auth/restablecer', undefined, { token, nueva: 'Otra2026clave' })).status === 400);
  check('Entra con la nueva contraseña', (await llamar('POST', '/auth/login', undefined, { email: 'donante@bab.bo', password: 'Donan2026nueva' })).status === 200);
  const ini = await llamar('POST', '/auth/dos-pasos/iniciar', coord);
  check('Pedir el código QR de la verificación en dos pasos', (ini.status === 201 || ini.status === 200) && /^otpauth:\/\//.test(ini.data.uri), ini.data);
  check('Un código equivocado no activa', (await llamar('POST', '/auth/dos-pasos/activar', coord, { codigo: '000000' === codigoTotp(ini.data.secreto) ? '111111' : '000000' })).status === 400);
  const act = await llamar('POST', '/auth/dos-pasos/activar', coord, { codigo: codigoTotp(ini.data.secreto) });
  check('Activar con el código de la aplicación', act.status === 201 || act.status === 200, act.data);
  const sinCodigo = await llamar('POST', '/auth/login', undefined, { email: 'coordinador@bab.bo', password: 'Coord123!' });
  check('Con dos pasos activo, la clave sola no basta (pide código)', sinCodigo.data?.requiereCodigo === true && !sinCodigo.data.access_token, sinCodigo.data);
  const conCodigo = await llamar('POST', '/auth/login', undefined, { email: 'coordinador@bab.bo', password: 'Coord123!', codigo: codigoTotp(ini.data.secreto) });
  check('Con la clave y el código entra', conCodigo.status === 200 && typeof conCodigo.data.access_token === 'string', conCodigo.data);
  const coordId = (await llamar('GET', '/auth/perfil', coord)).data.sub;
  check('El administrador puede quitar la verificación si perdió el teléfono', (await llamar('PATCH', `/auth/usuarios/${coordId}/quitar-dos-pasos`, admin)).status === 200);

  console.log('\nSeguridad');
  let bloqueado = false;
  for (let i = 0; i < 12 && !bloqueado; i++) {
    const r = await llamar('POST', '/auth/login', undefined, { email: 'admin@bab.bo', password: 'adivinando' });
    bloqueado = r.status === 429;
  }
  check('Demasiados intentos de login seguidos: 429 (bloqueo por un minuto)', bloqueado);
  const cab = await fetch(`${API}/salud`);
  check('Cabeceras de seguridad (helmet) presentes', cab.headers.get('x-content-type-options') === 'nosniff');

  console.log('\nRecepción de compras: una compra entra al inventario una sola vez');
  const loteCompraManual = await llamar('POST', '/lotes', admin, {
    origen: { tipo: 'compra', id: compra.data._id }, productoId: arroz._id,
    ubicacionId: central._id, cantidad: 20,
  });
  check('Los lotes de compra no se crean por fuera de Compras', loteCompraManual.status === 400, loteCompraManual.data);
  const compraRecibirParcial = await llamar('POST', `/compras/${compra.data._id}/recibir`, admin, {
    items: [{ productoId: arroz._id, cantidad: 19, ubicacionId: central._id }],
  });
  check('La recepción no acepta menos cantidad que la comprada', compraRecibirParcial.status === 400);
  const compraRecibirAjena = await llamar('POST', `/compras/${compra.data._id}/recibir`, admin, {
    items: [{ productoId: leche._id, cantidad: 20, ubicacionId: camara._id }],
  });
  check('La recepción no permite introducir otros productos', compraRecibirAjena.status === 400);
  const antesDeCompra = (await llamar('GET', '/lotes/stock', admin)).data.find((x: any) => x.nombre === 'Arroz')?.disponible ?? 0;
  const compraRecibida = await llamar('POST', `/compras/${compra.data._id}/recibir`, admin, {
    items: [{ productoId: arroz._id, cantidad: 20, ubicacionId: central._id, vencimiento: '2027-06-30' }],
  });
  check('Recibir la compra crea un lote y cambia estado a recibida', compraRecibida.status === 201 && compraRecibida.data.lotes.length === 1 && compraRecibida.data.compra.estado === 'recibida', compraRecibida.data);
  const despuesDeCompra = (await llamar('GET', '/lotes/stock', admin)).data.find((x: any) => x.nombre === 'Arroz')?.disponible ?? 0;
  check('La compra incrementa el stock en la cantidad adquirida', despuesDeCompra === antesDeCompra + 20);
  check('No se registra por segunda vez la misma compra', (await llamar('POST', `/compras/${compra.data._id}/recibir`, admin, {
    items: [{ productoId: arroz._id, cantidad: 20, ubicacionId: central._id }],
  })).status === 400);
  check('Una compra recibida no se puede modificar', (await llamar('PATCH', `/compras/${compra.data._id}`, admin, { fecha: hoy })).status === 400);
  check('Una compra recibida no se puede anular', (await llamar('PATCH', `/compras/${compra.data._id}/desactivar`, admin)).status === 400);

  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
