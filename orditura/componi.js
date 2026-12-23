// Rimette insieme una pagina: ogni pezzo è fisso oppure dipende da alcune delle cose già fatte.
export const componi = (pagina, testi, stato) => pagina.map((p) =>
  typeof p === 'number' ? testi[p] : testi[p[1][p[0].map((a) => stato[a]).join('')]]).join('')
