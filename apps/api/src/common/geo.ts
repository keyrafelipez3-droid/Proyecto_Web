/* Departamentos de Bolivia y cómo reconocerlos en un texto libre (zona o dirección). */

export const DEPARTAMENTOS_BO = ['LP', 'CB', 'SC', 'OR', 'PT', 'CH', 'TJ', 'BE', 'PA'] as const;
export type DepartamentoBo = (typeof DEPARTAMENTOS_BO)[number];

export const NOMBRE_DEPARTAMENTO: Record<DepartamentoBo, string> = {
  LP: 'La Paz',
  CB: 'Cochabamba',
  SC: 'Santa Cruz',
  OR: 'Oruro',
  PT: 'Potosí',
  CH: 'Chuquisaca',
  TJ: 'Tarija',
  BE: 'Beni',
  PA: 'Pando',
};

/* Capitales y municipios grandes que suelen escribirse en "zona" o "dirección" */
const PISTAS: [DepartamentoBo, string[]][] = [
  ['LP', ['la paz', 'el alto', 'viacha', 'achocalla', 'mecapaca', 'palca', 'caranavi', 'coroico', 'copacabana', 'achacachi', 'zona sur', 'sopocachi', 'miraflores', 'obrajes', 'calacoto', 'villa fatima', 'max paredes', 'irpavi', 'mallasa', 'senkata', 'rio seco', 'ciudad satelite']],
  ['CB', ['cochabamba', 'cercado cbba', 'cbba', 'sacaba', 'quillacollo', 'tiquipaya', 'colcapirhua', 'vinto', 'sipe sipe', 'punata', 'cliza', 'chapare', 'villa tunari', 'shinahota', 'aiquile']],
  ['SC', ['santa cruz', 'scz', 'montero', 'warnes', 'la guardia', 'cotoca', 'el torno', 'porongo', 'yapacani', 'san ignacio de velasco', 'puerto suarez', 'camiri', 'plan 3000', 'villa primero de mayo', 'pampa de la isla']],
  ['OR', ['oruro', 'huanuni', 'challapata', 'caracollo']],
  ['PT', ['potosi', 'uyuni', 'tupiza', 'villazon', 'llallagua', 'uncia']],
  ['CH', ['chuquisaca', 'sucre', 'monteagudo', 'camargo', 'padilla']],
  ['TJ', ['tarija', 'yacuiba', 'bermejo', 'villamontes', 'entre rios']],
  ['BE', ['beni', 'trinidad', 'riberalta', 'guayaramerin', 'rurrenabaque', 'san borja', 'santa ana del yacuma']],
  ['PA', ['pando', 'cobija', 'porvenir', 'puerto rico']],
];

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Adivina el departamento a partir de un texto libre. Devuelve null si no hay pistas claras. */
export function departamentoDesdeTexto(...textos: (string | undefined | null)[]): DepartamentoBo | null {
  const t = ` ${normalizar(textos.filter(Boolean).join(' '))} `;
  if (t.trim() === '') return null;
  // Si hay varias pistas, gana la más larga (la más específica)
  let mejor: { dep: DepartamentoBo; largo: number } | null = null;
  for (const [dep, pistas] of PISTAS) {
    for (const p of pistas) {
      if (t.includes(` ${p} `) && (!mejor || p.length > mejor.largo)) mejor = { dep, largo: p.length };
    }
  }
  return mejor?.dep ?? null;
}

/** Bolivia cabe entre estas latitudes y longitudes */
export const LIMITES_BO = { latMin: -23, latMax: -9.6, lngMin: -69.7, lngMax: -57.4 };
