// Áreas do mundo e as passagens entre elas.
// O mundo é dividido em áreas separadas: sair por uma passagem carrega a outra área.
// Cada passagem liga duas áreas e tem o mesmo nome dos dois lados: no layout de cada área,
// saidas[] diz onde fica a faixa que leva embora e chegadas[passagem] diz onde o mecânico aparece.

export interface AreaDef {
  nome: string;
  /** Falso enquanto a área ainda não foi construída: a passagem fica fechada. */
  aberta: boolean;
}

export const AREAS: Record<string, AreaDef> = {
  oficina: { nome: 'Oficina', aberta: true },
  bairro: { nome: 'Bairro', aberta: false },
};

/** Cada passagem liga duas áreas. */
export const PASSAGENS: Record<string, [string, string]> = {
  'oficina-oeste': ['oficina', 'bairro'],
  'oficina-leste': ['oficina', 'bairro'],
};

/** Para onde a passagem leva, saindo da área indicada. */
export function destinoDa(passagem: string, de: string): string | null {
  const p = PASSAGENS[passagem];
  if (!p) return null;
  return p[0] === de ? p[1] : p[1] === de ? p[0] : null;
}
