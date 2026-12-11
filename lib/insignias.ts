/**
 * Insignias de la comunidad: se ganan solas con lo que cada quien ya hizo (no se guardan en la base).
 * El cálculo está en lib/comunidad.ts; aquí, el catálogo y su pixel art 8×8 ("#" color, "+" brillo, "." vacío).
 */
export type IdInsignia = 'fundador' | 'veterano' | 'podio' | 'capitan' | 'red' | 'aprendiz' | 'retador' | 'mente' | 'vecino' | 'artista' | 'anfitrion' | 'arquitecto';

export type Insignia = { id: IdInsignia; nombre: string; como: string; color: string; brillo: string; px: string[] };

export const INSIGNIAS: Insignia[] = [
  {
    id: 'fundador', nombre: 'Fundador/a', como: 'Una de las primeras 50 cuentas de Undefined.', color: '#FFD166', brillo: '#FFF3C4',
    px: ['...##...', '...++...', '########', '.##++##.', '..####..', '.##..##.', '##....##', '........'],
  },
  {
    id: 'veterano', nombre: 'Veterano/a', como: 'Participó en un HackMeThon.', color: '#FA39BA', brillo: '#FFD3EE',
    px: ['#.......', '#####...', '#++++##.', '#+++++##', '#######.', '#.......', '#.......', '##......'],
  },
  {
    id: 'podio', nombre: 'Podio', como: 'Quedó en 1.º, 2.º o 3.º lugar en un evento.', color: '#FFD166', brillo: '#FFF3C4',
    px: ['########', '#+####+#', '.#++###.', '..####..', '...##...', '...##...', '..####..', '.######.'],
  },
  {
    id: 'capitan', nombre: 'Capitán/a', como: 'Fundó un equipo y lo capitaneó.', color: '#4F86EE', brillo: '#BFD4FF',
    px: ['...##...', '..#++#..', '...##...', '########', '...##...', '#..##..#', '##.##.##', '.######.'],
  },
  {
    id: 'red', nombre: 'En la red', como: 'Hizo equipo con 4 personas distintas o más.', color: '#3DDC97', brillo: '#B4F5D4',
    px: ['++....++', '##....##', '..#..#..', '...##...', '...##...', '..#..#..', '##....##', '++....++'],
  },
  {
    id: 'aprendiz', nombre: 'Aprendiz', como: 'Asistió a un taller.', color: '#7AA7FF', brillo: '#DCE7FF',
    px: ['........', '.##..##.', '#++##++#', '#++##++#', '#++##++#', '#++##++#', '.##..##.', '........'],
  },
  {
    id: 'retador', nombre: 'Retador/a', como: 'Resolvió un reto de la semana.', color: '#D946EF', brillo: '#F5C8FB',
    px: ['....###.', '...###..', '..###...', '.######.', '...###..', '..###...', '.###....', '.#......'],
  },
  {
    id: 'mente', nombre: 'Mente maestra', como: 'Resolvió 5 retos de la semana.', color: '#FFD3EE', brillo: '#FFFFFF',
    px: ['........', '#..##..#', '#.####.#', '########', '########', '#+#++#+#', '########', '........'],
  },
  {
    id: 'vecino', nombre: 'Vecino/a', como: 'Tiene casita en El Barrio del 3D World.', color: '#3DDC97', brillo: '#B4F5D4',
    px: ['...##...', '..####..', '.######.', '########', '.#++#.#.', '.#++#.#.', '.####.#.', '.######.'],
  },
  {
    id: 'anfitrion', nombre: 'Casa abierta', como: 'Participó con su casita en un concurso del Barrio.', color: '#F4A261', brillo: '#FFE0C2',
    px: ['...##...', '..#++#..', '.######.', '##.##.##', '.#++++#.', '.#+##+#.', '.#+##+#.', '########'],
  },
  {
    id: 'arquitecto', nombre: 'Arquitecto/a del Barrio', como: 'Ganó el 1.er lugar en una categoría del concurso de casitas.', color: '#FFD166', brillo: '#FFF3C4',
    px: ['#.#..#.#', '########', '.#+##+#.', '.######.', '..####..', '...##...', '..####..', '.######.'],
  },
  {
    id: 'artista', nombre: 'Artista pixel', como: 'Diseñó su avatar de pixel.', color: '#FF8DB4', brillo: '#FFD3EE',
    px: ['.##..##.', '#++####.', '#+######', '########', '.######.', '..####..', '...##...', '........'],
  },
];

export const INSIGNIA = Object.fromEntries(INSIGNIAS.map((i) => [i.id, i])) as Record<IdInsignia, Insignia>;
