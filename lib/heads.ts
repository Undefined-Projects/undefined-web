/** Encabezados de las páginas que no forman parte del carrusel de secciones. */
const g = (x: string, y: string, c: string) => `radial-gradient(55% 45% at ${x} ${y}, ${c} 0%, transparent 72%)`;

export const HEAD_CUENTA = {
  num: 'USR', title: 'Tu cuenta',
  bg: [g('85%', '10%', 'rgba(33,73,142,0.16)'), g('10%', '90%', 'rgba(250,57,186,0.08)')].join(', '),
};

export const headHack = (title: string, num = 'HMT') => ({
  num, title,
  bg: [g('90%', '5%', 'rgba(250,57,186,0.12)'), g('5%', '60%', 'rgba(33,73,142,0.16)'), g('60%', '100%', 'rgba(163,33,152,0.10)')].join(', '),
});

export const HEAD_BARRIO = {
  num: 'BRR', title: 'El Barrio',
  bg: [g('80%', '8%', 'rgba(255,209,102,0.10)'), g('8%', '85%', 'rgba(61,220,151,0.08)'), g('60%', '100%', 'rgba(250,57,186,0.08)')].join(', '),
};
