// Desenho de reserva: uma silhueta própria por tipo de arma, numa caixa de 100 × 75.
// "escuro" é a peça inteira; "claro" é a parte que recebe a pintura.
const F = {
  rifle: ['M3 33H33V31H53V29H73L95 33V46L86 45L74 40H71L75 54L68 55L63 40H56L50 58L42 56L47 40H33V37H3Z', 'M33 31H53V29H73L78 31V40H33Z'],
  precisao: ['M2 34H40V31H70L80 30L97 32V47L88 46L80 41H72L74 52L68 53L64 41H58L57 49H50V41H40V37H2ZM42 21H68V27H62V31H48V27H42Z', 'M40 31H70L80 30L97 32V40L80 38L72 41H40Z'],
  pistola: ['M24 25H76V35H72L80 58L66 61L59 41H50C50 47 44 47 43 41V35H24Z', 'M24 25H76V34H24Z'],
  pistolao: ['M14 22H78V35H74L83 61L68 64L60 42H50C50 48 43 48 42 42V35H14Z', 'M14 22H78V34H14Z'],
  sub: ['M10 33H24V29H66V33H92V46H88V37H70L74 54L67 55L62 40H52V60H44V40H24V36H10Z', 'M24 29H66V40H24Z'],
  escopeta: ['M3 30H58V28H72L96 36V48L84 44L72 42H56V40H46V42H24V40H10V36H3Z', 'M24 36H46V42H24ZM56 28H72L77 31V42H56Z'],
  metralhadora: ['M2 32H30V28H70L96 31V45L86 44L76 40L78 53L71 54L66 40H56V54H38V40H30V36H2ZM33 40L26 58H30L38 41Z', 'M30 28H70L76 30V40H30Z'],
  faca: ['M56 26L62 25L94 36L93 46L60 44H56Z', 'M4 40L46 24L58 28L56 41Z'],
  garra: ['M44 44L54 38L78 49C90 53 91 67 80 67C71 67 69 57 76 55L48 47Z', 'M10 20C24 13 45 22 54 38L44 44C36 32 24 25 10 20Z'],
  borboleta: ['M48 30L94 25L95 32L52 38ZM48 40L94 45L95 52L50 45Z', 'M4 38L44 28L52 36L48 43Z'],
  luva: ['M36 56H68V71H36Z', 'M35 57V31C35 26 42 26 42 31V15C42 10 49 10 49 15V11C49 6 56 6 56 11V15C56 10 63 10 63 15V21C63 16 70 16 70 21V57ZM35 46L25 35C21 31 26 26 30 30L37 37Z'],
};
export const FORMA = Object.fromEntries(Object.entries(F).map(([k, [a, b]]) => [k, { escuro: new Path2D(a), claro: new Path2D(b), inclina: k === 'luva' ? 0.12 : -0.12 }]));

/** desenha a silhueta numa caixa de largura w centrada na origem atual do contexto */
export function silhueta(ctx, classe, w, corClara, corEscura) {
  const f = FORMA[classe] || FORMA.rifle, k = w / 100;
  ctx.save();
  ctx.rotate(f.inclina); ctx.scale(k, k); ctx.translate(-50, -40);
  ctx.fillStyle = corEscura; ctx.fill(f.escuro);
  ctx.fillStyle = corClara; ctx.fill(f.claro);
  ctx.restore();
}
