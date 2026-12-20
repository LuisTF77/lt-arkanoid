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

  // Segunda parte (21 a 40): más plateados y dorados, menos cápsulas de ayuda y tres enemigos.
  // La bola sale más rápida en cada nivel (CONFIG.ball.levelSpeed) y los plateados aguantan más.
  level(21, 'Colmena', {
    2: '.s.s.s.s.s.s.',
    3: 'sbsbsbsbsbsbs',
    4: 'bmbmbmbmbmbmb',
    5: 'mGm.mGm.mGm.m',
    6: 'bmbmbmbmbmbmb',
    7: 'sbsbsbsbsbsbs',
    8: '.s.s.s.s.s.s.',
  }, { '4,0': 'L', '4,6': 'E', '6,4': 'C', '6,8': 'S', '3,1': 'D' }, 3),

  level(22, 'Cuadrícula', {
    2: 'G...G...G...G',
    3: 'ryryryryryryr',
    4: 'yryryryryryry',
    5: 'G.ssG.ssG.ssG',
    6: 'ccccccccccccc',
    7: 'ggggggggggggg',
    8: '.G.G.G.G.G.G.',
  }, { '3,2': 'L', '4,5': 'C', '6,6': 'E', '7,3': 'S', '3,10': 'D', '6,1': 'X' }, 3),

  level(23, 'Diamantes', {
    2: '..s.......s..',
    3: '.sms.....sms.',
    4: 'smymsGGGsmyms',
    5: '.sms.....sms.',
    6: '..s...s...s..',
    7: '.....sms.....',
    8: '....smyms....',
    9: '.....sms.....',
    10: '......s......',
  }, { '4,2': 'L', '4,10': 'E', '8,6': 'C', '3,2': 'S', '5,10': 'D' }, 3),

  level(24, 'Persianas', {
    2: 'sssssssssssss',
    3: 'ooooooooooooo',
    4: 'GGGGG...GGGGG',
    5: 'rrrrrrrrrrrrr',
    6: 'sssssssssssss',
    7: '...GGGGGGG...',
    8: 'bbbbbbbbbbbbb',
    9: 'yyyyyyyyyyyyy',
  }, { '3,6': 'L', '5,2': 'C', '8,10': 'E', '9,6': 'S', '5,10': 'D', '3,1': 'P' }, 3),

  level(25, 'Pinza', {
    2: 'GsssG...GsssG',
    3: 'GcccG...GcccG',
    4: 'GgggG...GgggG',
    5: 'GrrrG...GrrrG',
    6: 'GrrrG.s.GrrrG',
    7: 'G...G.s.G...G',
    8: '.....sss.....',
    9: 'mmmmmmmmmmmmm',
  }, { '2,2': 'L', '9,6': 'E', '5,10': 'C', '4,2': 'S', '8,6': 'D' }, 3),

  level(26, 'Cuevas', {
    2: 'rrrrrrrrrrrrr',
    3: 'rGGGGGrGGGGGr',
    4: 'rsssssrsssssr',
    5: 'rsGGGsrsGGGsr',
    6: 'rsyyysrsyyysr',
    7: 'rsssssrsssssr',
    8: 'r..s..r..s..r',
    9: 'bbbbbbbbbbbbb',
  }, { '2,6': 'L', '6,3': 'E', '6,9': 'C', '9,2': 'S', '9,10': 'D', '4,6': 'X' }, 3),

  level(27, 'Murallas', {
    2: 'G.G.G.G.G.G.G',
    3: 'sssssssssssss',
    4: 'sssssssssssss',
    5: '.GGGG...GGGG.',
    6: 'ccccccccccccc',
    7: 'ccccccccccccc',
    8: 'GGG.GGGGG.GGG',
    9: 'ooooooooooooo',
    10: 'ooooooooooooo',
  }, { '6,6': 'L', '9,6': 'E', '7,2': 'C', '10,10': 'S', '4,6': 'D' }, 3),

  level(28, 'Calavera', {
    2: '...sssssss...',
    3: '..sswwwwwss..',
    4: '.sswwwwwwwss.',
    5: '.sGGwwwwwGGs.',
    6: '.sGGwwwwwGGs.',
    7: '.sswwwGwwwss.',
    8: '..sswwwwwss..',
    9: '...swswswsw..',
    10: '....s.s.s....',
  }, { '4,6': 'L', '6,5': 'E', '8,6': 'C', '3,6': 'S', '9,4': 'D', '7,4': 'X' }, 3),

  level(29, 'Engranaje', {
    2: '....GsssG....',
    3: '..ss.yyy.ss..',
    4: '.sGyyyyyyyGs.',
    5: '.syyG...Gyys.',
    6: 'Gsyy.....yysG',
    7: '.syyG...Gyys.',
    8: '.sGyyyyyyyGs.',
    9: '..ss.yyy.ss..',
    10: '....GsssG....',
  }, { '4,6': 'L', '8,6': 'E', '6,2': 'C', '6,10': 'S', '3,6': 'D' }, 3),

  level(30, 'Tablero dorado', {
    2: 'sGsGsGsGsGsGs',
    3: 'm.m.m.m.m.m.m',
    4: 'GsGsGsGsGsGsG',
    5: '.m.m.m.m.m.m.',
    6: 'sGsGsGsGsGsGs',
    7: 'b.b.b.b.b.b.b',
    8: 'GsGsGsGsGsGsG',
    9: '.y.y.y.y.y.y.',
  }, { '3,6': 'L', '5,5': 'E', '7,2': 'C', '9,9': 'S', '3,0': 'D' }, 3),

  level(31, 'Remolino', {
    2: 'ccccccccccccc',
    3: 'c...........c',
    4: 'c.rrrrrrrrr.c',
    5: 'c.GGGGG.GGG.c',
    6: 'c.ooooooooo.c',
    7: 'c.GGG.GGGGG.c',
    8: 'c.sssssssss.c',
    9: 'csssssssssssc',
  }, { '4,6': 'L', '6,3': 'E', '8,6': 'C', '2,6': 'S', '6,9': 'D', '4,2': 'X' }, 3),

  level(32, 'Fortín doble', {
    2: 'GG.GGGGGGG.GG',
    3: 'sssssssssssss',
    4: 'sbbbsbbbsbbbs',
    5: 'sbGbsbGbsbGbs',
    6: 'sbbbsbbbsbbbs',
    7: 'sssssssssssss',
    8: '.G.G.G.G.G.G.',
    9: 'rrrrrrrrrrrrr',
  }, { '4,2': 'L', '6,6': 'E', '9,6': 'C', '4,10': 'S', '9,1': 'D' }, 3),

  level(33, 'Cascada', {
    2: 'y.y.y.y.y.y.y',
    3: 'yGyGyGyGyGyGy',
    4: 'o.o.o.o.o.o.o',
    5: 'oGoGoGoGoGoGo',
    6: 'r.r.r.r.r.r.r',
    7: 'rGrGrGrGrGrGr',
    8: 's.s.s.s.s.s.s',
    9: 'sGsGsGsGsGsGs',
    10: 'b.b.b.b.b.b.b',
    11: 's.s.s.s.s.s.s',
  }, { '2,6': 'L', '4,4': 'E', '6,8': 'C', '10,6': 'S', '7,2': 'D', '8,6': 'X' }, 3),

  level(34, 'Ojo', {
    2: '....sssss....',
    3: '..ssmmmmmss..',
    4: '.smmGGGGGmms.',
    5: 'smmG.yyy.Gmms',
    6: 'smmG.yGy.Gmms',
    7: 'smmG.yyy.Gmms',
    8: '.smmGG.GGmms.',
    9: '..ssmmmmmss..',
    10: '....sssss....',
  }, { '3,6': 'L', '6,5': 'E', '5,2': 'C', '9,6': 'S', '7,10': 'D' }, 3),

  level(35, 'Rejas', {
    2: 'sssssssssssss',
    3: 'GsGsGsGsGsGsG',
    4: 'GgGgGgGgGgGgG',
    5: 'GcGcGcGcGcGcG',
    6: 'GrGrGrGrGrGrG',
    7: 'GsGsGsGsGsGsG',
    9: 'sssssssssssss',
    10: 'w.w.w.w.w.w.w',
  }, { '5,5': 'L', '9,6': 'E', '4,1': 'C', '6,11': 'S', '10,6': 'D', '9,2': 'X' }, 3),

  level(36, 'Bastión', {
    2: 'GGGGGG.GGGGGG',
    3: 'sssssssssssss',
    4: 'syyyyyyyyyyys',
    5: 'syGGGGsGGGGys',
    6: 'symmmmmmmmmys',
    7: 'syGGGsssGGGys',
    8: 'sybbbbbbbbbys',
    9: 'sssssssssssss',
    10: '.G.G.G.G.G.G.',
  }, { '4,6': 'L', '6,6': 'E', '8,6': 'C', '4,1': 'S', '8,11': 'D' }, 3),

  level(37, 'Tormenta', {
    2: 'sssssssssssss',
    3: 'GGGG.ssssssss',
    4: 'rrrrrrrr.GGGG',
    5: 'GGGG.oooooooo',
    6: 'cccccccc.GGGG',
    7: 'GGGG.gggggggg',
    8: 'bbbbbbbb.GGGG',
    9: 'sssssssssssss',
    10: 'm.m.m.m.m.m.m',
  }, { '4,3': 'L', '6,4': 'E', '8,2': 'C', '5,9': 'S', '7,10': 'D', '2,6': 'X' }, 3),

  level(38, 'Ciudadela', {
    2: 'G.sssssssss.G',
    3: 'GsGGGsGsGGGsG',
    4: 'Gs.yyysyyy.sG',
    5: 'GsGGGsGsGGGsG',
    6: 'Gs.mmmsmmm.sG',
    7: 'GsGGGsGsGGGsG',
    8: 'Gs.rrrsrrr.sG',
    9: 'GsssssssssssG',
    10: '.ss.ss.ss.ss.',
    11: 's.s.s.s.s.s.s',
  }, { '4,4': 'L', '6,8': 'E', '8,4': 'C', '10,4': 'S', '2,6': 'D', '6,6': 'X' }, 3),

  level(39, 'Muro final', {
    2: 'sssssssssssss',
    3: 'sssssssssssss',
    4: 'G.G.G.G.G.G.G',
    5: 'yyyyyyyyyyyyy',
    6: 'mmmmmmmmmmmmm',
    7: 'sGsGsGsGsGsGs',
    8: 'bbbbbbbbbbbbb',
    9: 'rrrrrrrrrrrrr',
    10: 'GsGsGsGsGsGsG',
    11: 'ggggggggggggg',
    12: 'ccccccccccccc',
  }, { '5,6': 'L', '8,6': 'E', '11,3': 'C', '12,9': 'S', '6,2': 'D', '9,10': 'B', '3,6': 'X', '12,1': 'P' }, 3),

  // Jefe final: más vida, cuatro fases y disparos dirigidos a la pala. Flancos con dorados.
  level(40, 'Jefe final', {
    6: 'G...........G',
    7: 'ss.........ss',
    8: 'sG.........Gs',
    9: 'ss.........ss',
    10: '..s.......s..',
    11: 'ss.........ss',
  }, { '7,0': 'L', '9,12': 'E', '11,0': 'C', '9,1': 'P', '11,11': 'S', '10,2': 'P' }, 3, 'boss'),
];
