// Niveles fijos. Diseños propios, sin copiar los del arcade. Dificultad y motivos: especificación, sección 9.
// Códigos: w o c g r b m y (colores), s (plateado), G (dorado), . (vacío).
const EMPTY_ROW = '.............';

function enemies(max) {
  return { gates: [3, 9], maxEnemies: max, types: ['cono', 'orbe'] };
}

function level(n, name, cellsByRow, capsules, maxEnemies, objective = 'clear') {
  const cells = new Array(18).fill(EMPTY_ROW);
  for (const [r, text] of Object.entries(cellsByRow)) cells[Number(r)] = text;
  return {
    version: 1,
    id: `std-${String(n).padStart(2, '0')}`,
    name,
    cols: 13,
    rows: 18,
    cells,
    capsules,
    enemies: enemies(maxEnemies),
    objective,
  };
}

export const STD_LEVELS = [
  level(1, 'Filas de colores', {
    4: '.rrrrrrrrrrr.',
    5: '.yyyyyyyyyyy.',
    6: '.bbbbbbbbbbb.',
  }, { '4,6': 'L', '5,3': 'E', '6,9': 'S' }, 0),

  level(2, 'Pirámide', {
    3: '......y......',
    4: '.....rrr.....',
    5: '....ccccc....',
    6: '...ggggggg...',
    7: '..bbbbbbbbb..',
    8: '.ooooooooooo.',
  }, { '5,6': 'C', '7,4': 'D', '8,6': 'P' }, 0),

  level(3, 'Rombo', {
    2: '......s......',
    3: '.....ccc.....',
    4: '....ggggg....',
    5: '...rrrrrrr...',
    6: '..smmmmmmms..',
    7: '...bbbbbbb...',
    8: '....yyyyy....',
    9: '.....ooo.....',
    10: '......s......',
  }, { '5,6': 'B', '6,4': 'L', '7,8': 'S' }, 0),

  level(4, 'Muro con huecos', {
    2: '.s.s.s.s.s.s.',
    3: 'ooooo...ooooo',
    4: 'ccccc...ccccc',
    5: 'ggggg...ggggg',
    6: 'rrrrr...rrrrr',
  }, { '3,0': 'E', '5,12': 'C', '4,4': 'S', '6,8': 'L', '2,3': 'D', '4,9': 'X' }, 1),

  level(5, 'Ondas', {
    2: '......s......',
    3: 'ooccooccoocco',
    4: '.ooccooccoocc',
    5: 'c.ooccooccooc',
    6: 'cc.ooccooccoo',
    7: 's.s.s.s.s.s.s',
  }, { '3,2': 'L', '4,6': 'E', '5,4': 'D', '7,6': 'P', '6,9': 'S' }, 1),

  level(6, 'Dos torres', {
    2: 'G...s...s...G',
    3: '..G.......G..',
    4: '.sss.....sss.',
    5: '.ccc.....ccc.',
    6: '.ggg.....ggg.',
    7: '.rrr.....rrr.',
    8: '.bbb.....bbb.',
    9: '.yyy.....yyy.',
  }, { '4,2': 'E', '6,10': 'L', '8,1': 'C', '5,11': 'S', '2,4': 'D' }, 1),

  level(7, 'Escalera', {
    2: 'G............',
    3: '.........oooo',
    4: '.......cccccc',
    5: '.....gggggggg',
    6: '...rrrrrrrrrr',
    7: '.bbbbbbbbbbbb',
    8: 'G.s.s.G.s.s.G',
    9: '.G.s.s.G.s.s.',
  }, { '4,12': 'L', '6,5': 'C', '7,2': 'E', '8,4': 'S', '5,10': 'D' }, 1),

  level(8, 'Cruz', {
    2: '.....sss.....',
    3: '.....ccc.....',
    4: '.....ggg.....',
    5: '.....rrr.....',
    6: '.sssbbbbbsss.',
    7: '.GGGmmmmmGGG.',
    8: '.....yyy.....',
    9: '.....ooo.....',
    10: '.....G.G.....',
    11: '......s......',
  }, { '3,6': 'L', '6,6': 'C', '9,6': 'E', '6,2': 'S', '4,5': 'D', '5,6': 'X' }, 2),

  level(9, 'Marcos', {
    2: '.GsssssssssG.',
    3: '.c.........c.',
    4: '...GoooooG...',
    5: '.c.s.....s.c.',
    6: '.c.s.....s.c.',
    7: '.c.o.....o.c.',
    8: '...GoooooG...',
    9: '.c.........c.',
    10: '.GcccccccccG.',
  }, { '3,1': 'L', '5,3': 'E', '6,9': 'C', '7,11': 'S', '10,6': 'D' }, 2),

  level(10, 'Ajedrez', {
    3: 'w.w.w.w.w.w.w',
    4: '.c.c.c.c.c.c.',
    5: 'g.g.g.g.g.g.g',
    6: '.s.s.s.s.s.s.',
    7: 'G.G.G.G.G.G.G',
    8: '.s.s.s.s.s.s.',
    9: '..G...G...G..',
  }, { '3,0': 'L', '4,3': 'E', '5,6': 'C', '6,5': 'S', '8,7': 'D' }, 2),

  level(11, 'Arco', {
    2: '.....sss.....',
    3: '...yyyyyyy...',
    4: '..yy.....yy..',
    5: '.ss.......ss.',
    6: '.ss.......ss.',
    7: '.GG.......GG.',
    8: '.GG.......GG.',
    9: '.oo.......oo.',
    10: '.oo.......oo.',
    11: '.cc.......cc.',
  }, { '3,5': 'L', '5,1': 'E', '9,11': 'C', '2,6': 'S', '10,2': 'D', '3,3': 'X' }, 2),

  level(12, 'Zigzag', {
    3: 'oooooooo.....',
    4: '....cccccccc.',
    5: 'gggggggg.....',
    6: '....rrrrrrrr.',
    7: 'bbbbbbbb.....',
    8: 'sGsGsGsGsGsGs',
    9: '.s.s.s.s.s.s.',
    10: '..G..G..G..G.',
  }, { '3,0': 'L', '4,11': 'E', '5,2': 'C', '6,10': 'S', '9,5': 'D' }, 2),

  level(13, 'Corazón', {
    2: '..GGG...GGG..',
    3: '..rrr...rrr..',
    4: '.rrrrr.rrrrr.',
    5: '.ssrrrrrrrss.',
    6: '.ssrrrrrrrss.',
    7: '..srrrrrrrs..',
    8: '...srrrrrs...',
    9: '....srrrs....',
    10: '.....GGG.....',
  }, { '4,2': 'L', '5,6': 'E', '6,9': 'C', '8,5': 'S', '9,6': 'D' }, 3),

  level(14, 'Espiral', {
    2: 'sssssssssssss',
    3: 'c...........c',
    4: 'c.GGGGGGG.c..',
    5: 'c.G.......G.c',
    6: 'c.G.ooooo.G.c',
    7: 'c.G.......G.c',
    8: 'c.GGGG.....cc',
    9: 'c...........c',
    10: 'ccccccccccccc',
  }, { '2,6': 'L', '3,0': 'E', '6,6': 'C', '9,12': 'S', '10,3': 'D', '6,4': 'X' }, 3),

  level(15, 'Fortaleza', {
    2: 'G.G.G.G.G.G.G',
    3: 'sssssssssssss',
    4: 's.rrrrrrrrr.s',
    5: 's.rrrrrrrrr.s',
    6: 's.rr.GGG.rr.s',
    7: 's.rrrrrrrrr.s',
    8: '.GG.......GG.',
  }, { '3,6': 'L', '5,6': 'E', '7,4': 'C', '4,3': 'S', '6,2': 'D' }, 3),

  level(16, 'Ventanas', {
    3: 'bbbbbbbbbbbbb',
    4: 'bGGbGGbGGbGGb',
    5: 'bsGbsGbsGbsGb',
    6: 'bssbssbssbssb',
    7: 'bbbbbbbbbbbbb',
    8: '.s.s.s.s.s.s.',
  }, { '3,0': 'L', '3,12': 'E', '5,1': 'C', '7,6': 'S', '8,3': 'D' }, 3),

  level(17, 'Túneles', {
    3: 'ccccccccccccc',
    4: 'GGG..GGG..GGG',
    5: 'sssssssssssss',
    7: 'ooooooooooooo',
    8: 'sssssssssssss',
    9: '.rrrrrrrrrrr.',
  }, { '3,2': 'L', '5,6': 'E', '7,10': 'C', '8,3': 'S', '9,6': 'D', '7,6': 'X' }, 3),

  level(18, 'Laberinto', {
    3: 'rrrrrrrrrrrrr',
    4: 'GGGG.....GGGG',
    5: 'ooooooooooooo',
    7: '.GGG.....GGG.',
    8: 'ccccccccccccc',
    9: '.s.s.s.s.s.s.',
    10: 'sssssssssssss',
  }, { '3,6': 'L', '5,6': 'E', '8,6': 'C', '9,3': 'S', '10,10': 'D' }, 3),

  level(19, 'Doble muro', {
    2: 'sssssssssssss',
    3: 'GG.GG.GG.GG..',
    4: 'GG.GG.GG.GG..',
    5: 'rrrrrrrrrrrrr',
    6: 'ooooooooooooo',
    7: '.s.s.s.s.s.s.',
    8: 'yyyyyyyyyyyyy',
    9: '.b.b.b.b.b.b.',
  }, { '5,6': 'L', '2,6': 'E', '6,3': 'C', '8,6': 'S', '7,5': 'D' }, 3),

  // Nivel del jefe: los ladrillos plateados laterales protegen los flancos.
  level(20, 'Jefe', {
    7: 'ss.........ss',
    8: 'ss.........ss',
    9: 'ss.........ss',
    10: 'ss.........ss',
    11: 'ss.........ss',
  }, { '7,0': 'L', '9,12': 'E', '11,0': 'C', '8,1': 'P', '10,11': 'P' }, 2, 'boss'),
];
