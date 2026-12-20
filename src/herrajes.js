// El conjunto real, en números: medidas, piezas, pesos y la conversión de cada ajuste digital a uno medible.
// Lo usan la física (peso de la jaula), el 3D de Construcción y las listas en pantalla. Medidas en metros.
const rad = Math.PI / 180, HIERRO = 7850;
export const RE = 0.29, LT = 0.85;
// posiciones a lo ancho (z) y alturas sobre el fondo del barril (h)
export const M = {
  zunchos: [.06, .33, .78, .92, 1.18, 1.46], hz: .038, ez: .0048,
  zL0: .297, zL1: .337, zP1: .350, zQ1: .363, zB: .393, b: .060, zR: .48, zT: .40,          // larguero, planchuela roscada, placa, brazo, rodamiento, poste de topes
  h0: -.05, h1: 1.50, hp0: .50, hp1: .95, hPlaca: .23, dEje: .04,
  xT: -.49, rDuro: .33, xRiel: -.21, rAtras: .54, rAdel: .37, amo: .33,                      // topes
  xb0: -.60, xb1: .30, tubo: .08, tubi: .07,
};
export const KMOTO = 19000, CARRERA = .070, RADIOS = [.125, .15, .175, .2];                // amortiguador de moto 110: N/m por unidad y recorrido útil
const kgm = { '80x40': 5.71, '60x60': 7.03, '80x80': 7.72, '70x70': 6.71, '40x40': 2.39, '50x50': 4.70, p3: 7.59, p5: 12.66, p5f: 6.33, p15: 1.424, ang: 3.63, eje: 9.86 };
// peso propio de lo que gira, además de los barriles: respecto del eje a la altura a
export function jaula(a) {
  const P = [ // kg, altura sobre el fondo, inercia propia
    [2 * 1.55 * kgm['80x40'], .725, 1.55 ** 2 / 12], [2 * .45 * kgm.p3, .725, .45 ** 2 / 12],
    ...M.zunchos.map(h => [2 * 1.005 * kgm.p15, h, .2945 ** 2 / 2]), [2 * .59 * kgm.ang + 1.2, -.03, .01], [2.3, .85, .042], [3, .72, .2]];
  let m = 0, mp = 0, I = 0; for (const [q, h, i] of P) { m += q; mp += q * (h - a); I += q * (i + (h - a) ** 2); }
  const placa = 2 * .23 * kgm.p5 + 2 * .17 * kgm.eje + 1, L = M.rAdel + M.rAtras, br = 2 * L * kgm['60x60'], x = (M.rAdel - M.rAtras) / 2;
  return { m: m + placa + br, mp, mx: br * x, I: I + placa * .004 + br * (L * L / 12 + x * x) };
}
export const pilaLastre = kg => kg / 2 / (.127 * .158 * HIERRO);                             // alto de cada una de las dos pilas de chapas
export const hLastre = kg => -.055 - pilaLastre(kg) / 2;
export const radioDe = rig => RADIOS.reduce((m, r) => Math.abs(rigidezDe(r) - rig) < Math.abs(rigidezDe(m) - rig) ? r : m);
export const rigidezDe = r => 2 * KMOTO * r * r * rad;                                       // N·m por grado con un amortiguador por lado
export const alturaEje = (a, lastre) => Math.max(.95, Math.min(1.25, Math.ceil((Math.hypot(a + .055 + pilaLastre(lastre), .3) + .12) / .05 - 1e-6) * .05));

// ---- soga con contrapeso (valores PROVISORIOS, a medir en obra). Una soga y un contrapeso por lado.
// La soga va del punto de amarre en el brazo (a "amarre" mm del eje) a una roldana arriba del poste y baja al contrapeso.
// Al volcar, el brazo recoge soga: primero se come la holgura, después levanta el peso (tope blando) y cuando el peso
// llega al final de su recorrido, choca contra el tope duro.
export const SOGA_PROV = { peso: 50, recorrido: 300, holgura: 690, amarre: 500 };
export const angSoga = p => { const r = p.amarre / 1000, b = p.previa; return { inicio: b + p.holgura / 1000 / r / rad, duro: b + (p.holgura + p.recorrido) / 1000 / r / rad }; };
export const largoSoga = p => p.holgura / 1000 + Math.hypot(p.amarre / 1000, .9) + .9 + .3;   // m por lado: holgura + tramo al poste + bajada + nudos

// ---- geometría de los topes, con el eje en (0,0)
export const XF = M.xT + M.tubi / 2 + .045 + M.amo, RT = .025;                              // centro del taco con el amortiguador suelto; radio del taco
export const salidaInicio = (g, r) => { const t = g * rad; return (r * Math.cos(t) - XF - RT) / Math.sin(t) - M.b / 2; };
export const salidaDuro = g => { const t = g * rad; return (M.rDuro * Math.cos(t) - M.b / 2) / Math.sin(t) - M.xRiel; };
export const salidaPrevia = g => { const t = g * rad; return -M.xT * Math.tan(t) - M.b / 2 / Math.cos(t) + .07; };

// ---- cada ajuste digital y su medida en el taller. f: digital -> medida; [lo, hi]: lo que permite el herraje
const n1 = v => v.toLocaleString('es-AR', { maximumFractionDigits: 1 });
export const AJUSTES = [
  { id: 'bajoMitad', t: 'Altura del eje en el barril', dig: v => `${n1(v)} cm debajo de la mitad`, u: 'mm', f: p => (LT - p.bajoMitad / 100) * 1000, lo: 0, hi: 25, paso: 1, rango: [0, 25],
    que: 'Se corre la placa del eje sobre la planchuela roscada del larguero, igual de los dos lados.', mide: 'Del centro del eje al borde de abajo del barril, con cinta.',
    fino: 'Grueso: agujeros M12 cada 25 mm. Fino: las ranuras de la placa y el tornillo de empuje M12, 1,75 mm por vuelta.', tol: '± 2 mm, y los dos lados iguales entre sí a 1 mm.' },
  { id: 'previa', t: 'Inclinación previa', dig: v => `${n1(v)}°`, u: 'mm', f: p => salidaPrevia(p.previa) * 1000, lo: 0, hi: 15, paso: .1, rango: [0, 10],
    que: 'Se enrosca o desenrosca el tornillo de apoyo M20, arriba del poste de topes. Ahí descansa la cola del brazo.', mide: 'Del poste a la punta de la goma, con calibre. Se controla con un nivel digital apoyado en el barril.',
    fino: 'Una vuelta = 2,5 mm = 0,3°. Se traba con contratuerca.', tol: '± 0,2° con nivel digital.' },
  { id: 'lastre', t: 'Lastre en el fondo', dig: v => `${n1(v)} kg`, u: 'kg', f: p => p.lastre, lo: 0, hi: 50, paso: 1, rango: [0, 50],
    que: 'Se agregan chapas en las dos varillas M16 debajo del fondo, repartidas entre las dos.', mide: 'Chapas contadas y pesadas en balanza. Cada una: planchuela de 5" × 1/4" cortada a 158 mm = 1 kg.',
    fino: 'De a 1 kg. Arriba de 20 kg conviene 5" × 1/2" (2 kg cada una).', tol: '± 0,1 kg.' },
  { id: 'peso', t: 'Contrapeso, cada lado (provisorio)', dig: v => `${n1(v)} kg`, u: 'kg', f: p => p.peso, lo: 5, hi: 120, paso: 1, rango: [10, 100],
    que: 'Se carga o se descarga el balde del contrapeso, igual de los dos lados.', mide: 'Cada contrapeso colgado de una balanza de gancho.', fino: 'Hormigón, arena o chapas de 1 kg. Más peso = frena antes y vuelve con más fuerza.', tol: '± 0,5 kg, los dos lados iguales.' },
  { id: 'recorrido', t: 'Recorrido del contrapeso (provisorio)', dig: v => `${n1(v)} mm`, u: 'mm', f: p => p.recorrido, lo: 50, hi: 600, paso: 10, rango: [100, 500],
    que: 'Se corre el tope del contrapeso por la guía: agujeros cada 50 mm. Cuando el contrapeso llega ahí, es el tope duro.', mide: 'Con el contrapeso apoyado abajo: de su cara de arriba a la cara del tope, con cinta.', fino: 'Entre agujeros, suplementos de goma de 10 mm.', tol: '± 5 mm, los dos lados iguales.' },
  { id: 'holgura', t: 'Holgura de la soga (provisorio)', dig: v => `${n1(v)} mm`, u: 'mm', f: p => p.holgura, lo: 0, hi: 1200, paso: 10, rango: [0, 1100],
    que: 'Se corre el nudo de la soga en el ojal del brazo. Más holgura = el contrapeso empieza a subir más tarde.', mide: 'Barril en el apoyo y contrapeso apoyado: tirar de la soga hasta que quede tensa y medir cuánto salió desde una marca de cinta.', fino: 'Con tensor de rosca en el amarre se afina de a 5 mm.', tol: '± 10 mm, los dos lados iguales.' },
  { id: 'amarre', t: 'Distancia del eje al amarre (provisorio)', dig: v => `${n1(v)} mm`, u: 'mm', f: p => p.amarre, lo: 200, hi: 700, paso: 10, rango: [300, 540],
    que: 'Se pasa el bulón de ojo a otro agujero de la cola del brazo. Más lejos del eje = la soga recoge más rápido y frena más fuerte.', mide: 'Del centro del eje al centro del ojal, con cinta.', fino: 'Agujeros Ø13 cada 40 mm, de 300 a 540 mm.', tol: '± 3 mm.' },
  { id: 'friccion', t: 'Roce del eje', dig: v => `${n1(v)} N·m`, u: 'kg', f: p => p.friccion / 9.81 / M.rAtras, lo: 0, hi: 30, paso: 1, rango: [1, 12], lee: 1,
    que: 'No se regula: sale del rodamiento. Con rodamientos, 2 a 5 N·m; con bujes de bronce engrasados, cerca de 10.', mide: 'Con el barril vacío y equilibrado, tirar de la punta larga del brazo con una balanza de mano hasta que arranque.', fino: '', tol: '' },
  { id: 'caudal', t: 'Retorno del filtro', dig: v => `${n1(v)} L/min`, u: 's', f: p => p.caudal ? 1200 / p.caudal : 0, lo: 10, hi: 500, paso: 10, rango: [10, 500],
    que: 'Se regula con la llave esférica de la entrada.', mide: 'Segundos que tarda en llenar un balde de 20 L.', fino: '', tol: '± 5 %.' }];

// ---- piezas: medidas de corte, cantidad, peso por unidad, paso del armado
const c = (id, nom, mat, corte, cant, kg, paso, nota = '') => ({ id, nom, mat, corte, cant, kg, paso, nota });
export const PIEZAS = [
  c('base', 'Base del lateral', 'Caño estructural 80 × 80 × 3,2', 900, 2, .9 * kgm['80x80'], 1),
  c('posteE', 'Poste exterior', 'Caño estructural 80 × 80 × 3,2', 650, 2, .65 * kgm['80x80'], 1, 'Dos agujeros pasantes Ø13, a 50 y 150 mm de la punta de arriba.'),
  c('riosD', 'Riostra de adelante', 'Caño estructural 40 × 40 × 2', 600, 2, .6 * kgm['40x40'], 1, 'Puntas cortadas en ángulo: presentar y marcar.'),
  c('riosT', 'Riostra de atrás', 'Caño estructural 40 × 40 × 2', 710, 2, .71 * kgm['40x40'], 1, 'Puntas cortadas en ángulo: presentar y marcar.'),
  c('pata', 'Pata de anclaje', 'Planchuela 5" × 1/4"', 150, 4, .15 * kgm.p5f, 1, 'Dos agujeros Ø14, uno a cada lado de la base.'),
  c('trav', 'Travesaño', 'Caño estructural 80 × 80 × 3,2', 864, 2, .864 * kgm['80x80'], 2),
  c('chapaU', 'Chapa de unión del travesaño', 'Planchuela 3" × 5/16"', 170, 4, .17 * 4.74, 2, 'Dos agujeros Ø13 a 140 mm entre centros.'),
  c('topeE', 'Poste de topes, exterior', 'Caño estructural 80 × 80 × 3,2', 470, 2, .47 * kgm['80x80'], 2, 'Dos agujeros pasantes Ø13, a 40 y 140 mm de la punta de arriba.'),
  c('posteI', 'Poste interior', 'Caño estructural 70 × 70 × 3,2', 650, 2, .65 * kgm['70x70'], 3, 'Agujeros pasantes Ø13 cada 50 mm.'),
  c('topeI', 'Poste de topes, interior', 'Caño estructural 70 × 70 × 3,2', 800, 2, .8 * kgm['70x70'], 3, 'Agujeros Ø13 cada 50 mm. Arriba, tapa de 1/4" con tuerca M20 soldada.'),
  c('cabezal', 'Asiento del rodamiento', 'Planchuela 3" × 1/2"', 230, 2, .23 * kgm.p3, 3, 'Dos agujeros Ø15 a 137 mm (controlar con el soporte en la mano).'),
  c('ucp', 'Soporte de pie con rodamiento UCP208', 'Rodamiento de pedestal, eje de 40 mm', 0, 2, 1.9, 3, 'Alternativa: buje de bronce Ø40/50 × 60 en caja partida, con alemite.'),
  c('tirante', 'Tirante entre postes', 'Planchuela 2" × 1/4"', 570, 2, .57 * 2.53, 3, 'Dos agujeros Ø13 a 490 mm.'),
  c('larg', 'Larguero', 'Caño estructural 80 × 40 × 3,2', 1550, 2, 1.55 * kgm['80x40'], 4, 'El lado de 80 va mirando adelante y atrás.'),
  c('planR', 'Planchuela roscada', 'Planchuela 3" × 1/2"', 450, 2, .45 * kgm.p3, 4, 'Dos filas de agujeros roscados M12 cada 25 mm, a 50 mm entre filas.'),
  c('zuncho', 'Medio zuncho', 'Planchuela 1 1/2" × 3/16"', 1005, 12, 1.005 * kgm.p15, 4, 'Cilindrado a Ø589 interior, con orejas de 40 mm dobladas y agujero Ø11.'),
  c('cruz', 'Ángulo de apoyo del fondo', 'Ángulo 2" × 3/16"', 590, 2, .59 * kgm.ang + .3, 4, 'Con una oreja de 50 × 50 × 1/4" en cada punta, tuerca M12 soldada.'),
  c('barA', 'Barril de abajo', 'Tambor de acero de 200 L', 880, 1, 15, 5, 'Sacar solo la tapa, por dentro de la pestaña. La pestaña queda. Agujero de 2" en el centro del fondo.'),
  c('barB', 'Barril de arriba', 'Tambor de acero de 200 L', 880, 1, 15, 5, 'Sacar tapa y fondo, por dentro de las pestañas. Repasar el filo.'),
  c('manga', 'Manga de unión', 'Chapa 1,6 mm × 100 mm', 1850, 1, 2.3, 5, 'Cierra con 2 bulones M8. Abajo, banda de EPDM de 3 mm.'),
  c('pasam', 'Pasamuros de 2"', 'Bronce o PVC, con dos gomas', 0, 1, .6, 5),
  c('placa', 'Placa del eje', 'Planchuela 5" × 1/2"', 230, 2, .23 * kgm.p5, 6, 'Cuatro ranuras de 13 × 40 a 50 × 150 mm. Agujero Ø40 en el centro.'),
  c('brazo', 'Brazo de topes', 'Caño estructural 60 × 60 × 4', 910, 2, .91 * kgm['60x60'], 6, 'Agujero Ø40 a 370 mm de la punta de adelante. En la cola, agujeros Ø13 para el ojal de la soga, cada 40 mm de 300 a 540 mm del eje.'),
  c('munon', 'Muñón', 'Redondo SAE 1045 Ø40', 170, 2, .17 * kgm.eje, 6, 'Torneado a medida del rodamiento (tolerancia h7).'),
  c('mastil', 'Mástil de la roldana (provisorio)', 'Caño estructural 50 × 50 × 3,2', 450, 2, .45 * kgm['50x50'], 8, 'Entra en la punta del poste de topes; dos bulones M12. Arriba, dos orejas de 1/4" con agujero Ø13 para el eje de la roldana.'),
  c('roldana', 'Roldana', 'Polea de Ø120 para soga de 12 mm, con buje o rulemán y eje M12', 0, 2, .8, 8),
  c('guia', 'Guía del contrapeso (provisorio)', 'Caño estructural 40 × 40 × 2', 1000, 4, 1 * kgm['40x40'], 8, 'Dos por lado, a 200 mm entre caras. Agujeros Ø13 cada 50 mm en los 600 de arriba, para el tope.'),
  c('contrapeso', 'Contrapeso (provisorio)', 'Balde de 20 L con hormigón y gancho de ojo M12 colado adentro, o chapas en una varilla', 0, 2, 50, 8, 'Pesarlo y anotar. Dos orejas a los costados que corran por la guía.'),
  c('topeC', 'Tope del contrapeso (tope duro)', 'Planchuela 2" × 1/4" con taco de poliuretano de 20 mm', 240, 2, .24 * 2.53 + .1, 8, 'Cruza las dos guías con un bulón M12 a cada lado.'),
  c('ojal', 'Ojal de amarre en el brazo', 'Bulón de ojo M12, 8.8, con tuerca autofrenante', 0, 2, .2, 8, 'Agujeros Ø13 en la cola del brazo, cada 40 mm de 300 a 540 mm del eje.'),
  c('soga', 'Soga', 'Poliéster trenzado Ø12, rotura 2.000 kg o más, con guardacabos en las dos puntas', 2500, 2, .25, 8, 'Largo según la holgura: ver arriba.'),
  c('tApoyo', 'Apoyo de regreso', 'Bulón M20 × 200, 8.8, con contratuerca y goma de 20 mm', 0, 2, .6, 8),
  c('varL', 'Varilla de lastre', 'Varilla roscada M16 sobre planchuela 1 1/2" × 3/16" de 260', 300, 2, .85, 9),
  c('lastre', 'Chapa de lastre (1 kg)', 'Planchuela 5" × 1/4"', 158, 0, 1, 9, 'Agujero Ø17 en el centro.'),
  c('mang', 'Manguera flexible de 2"', 'PVC con espiral', 2000, 1, 1.6, 9, 'Tiene que quedar floja en todo el giro.'),
  c('reten', 'Válvula de retención de 2" y llave esférica', 'PVC', 0, 1, .8, 9, 'Sin retención, el agua vuelve al filtro cuando para la bomba.')];
export const BULONES = [['Bulón M12 × 110, 8.8, tuerca autofrenante y 2 arandelas', 20, 'travesaños (8), postes telescópicos (8), tirantes (4)'], ['Bulón M12 × 40, 8.8, con arandela gruesa', 8, 'placas del eje'],
  ['Bulón M12 × 60, rosca completa', 4, 'tornillos de empuje del eje, con ángulo de 2"'], ['Bulón M12 × 70', 12, 'mástiles (4), topes del contrapeso (4), ángulos de fondo (4)'], ['Bulón M10 × 60', 12, 'orejas de los zunchos'], ['Bulón M14 × 50', 4, 'soportes de los rodamientos'],
  ['Anclaje de expansión M12 × 100', 8, 'patas, en hormigón de 10 cm o más'], ['Sellador de poliuretano, banda de EPDM de 3 mm, goma de 2 mm bajo los zunchos', 1, 'juego'], ['Antióxido epoxi y esmalte', 1, 'juego'], ['Cadena de 8 mm con dos grilletes', 1, 'traba para trabajar en el barril']];

// ---- soldaduras
export const SOLD = [
  ['S1', 'Muñón a placa', 'Filete de 8 mm en toda la vuelta por fuera. Por dentro, chaflán de 5 mm relleno y amolado al ras.', 1],
  ['S2', 'Muñón a brazo', 'Filete de 6 mm en toda la vuelta, sobre la cara de afuera del brazo.', 1],
  ['S3', 'Brazo a placa', 'Filete de 5 mm, arriba y abajo, 127 mm cada cordón.', 1],
  ['S4', 'Planchuela roscada a larguero', 'Filete de 5 mm, tramos de 50 mm cada 100, alternados de los dos lados para que no se tuerza.'],
  ['S5', 'Zuncho a larguero', 'Filete de 4 mm, dos cordones de 60 mm por zuncho.'],
  ['S6', 'Poste exterior a base', 'Filete de 5 mm en toda la vuelta.', 1],
  ['S7', 'Riostras a poste y base', 'Filete de 4 mm en toda la vuelta.'],
  ['S8', 'Travesaño a chapa de unión', 'Filete de 5 mm en toda la vuelta.'],
  ['S9', 'Poste de topes a travesaño trasero', 'Filete de 5 mm en toda la vuelta.', 1],
  ['S10', 'Poste interior a asiento del rodamiento', 'Filete de 5 mm en toda la vuelta.'],
  ['S11', 'Orejas de la roldana al mástil', 'Filete de 5 mm en toda la vuelta.', 1],
  ['S12', 'Tuerca M20 del apoyo', 'Filete de 5 mm alrededor de la tuerca, con un bulón puesto para no deformar la rosca.'],
  ['S13', 'Patas a base', 'Filete de 5 mm, dos cordones de 80 mm.']];

export const PASOS = [
  ['Dos laterales iguales', 'Cortar base, poste y riostras. Puntear acostado sobre el piso, medir que las diagonales den y recién ahí soldar. El segundo se arma encima del primero, para que salgan iguales.'],
  ['Unir los laterales', 'Soldar las chapas a los travesaños y los postes de topes al travesaño de atrás. Abulonar con M12. Medir las dos diagonales del piso: diferencia máxima, 3 mm.'],
  ['Postes de altura y rodamientos', 'Meter los postes interiores, elegir el agujero y pasar dos M12 por poste. Abulonar los rodamientos sin apretar. Un caño derecho de 40 mm que pase por los dos tiene que girar con la mano: ahí se aprietan.'],
  ['Dos medias jaulas', 'Soldar seis medios zunchos y la planchuela roscada a cada larguero. Conviene puntearlos con el barril de molde. Las dos mitades quedan espejadas.'],
  ['Barriles adentro de la jaula', 'Cortar tapas y fondo, poner el pasamuros y apoyar un barril sobre el otro, pestaña con pestaña, con EPDM y sellador. Cerrar la manga, después la jaula, con goma de 2 mm y bulones M10. Al barril no se le suelda nada.'],
  ['Placas con eje y brazo', 'Soldar muñón, placa y brazo en una sola pieza por lado, en escuadra a 90°. Presentarlas en la medida del eje y apretar los cuatro M12. Los dos muñones tienen que quedar en línea: controlar con un hilo, 1 mm como máximo.'],
  ['Montar en el bastidor', 'Con el barril vacío y aparejo, o entre tres personas. Son unos 115 kg. Anclar el bastidor al piso antes de seguir.'],
  ['Soga y contrapeso', 'Abulonar mástiles y roldanas. Parar las guías, colgar los contrapesos pesados y poner los topes a la medida del recorrido. Pasar la soga por la roldana y atarla al ojal del brazo con la holgura de «Ajustes». Los dos lados tienen que tensarse juntos. Regular el apoyo de regreso.'],
  ['Lastre y agua', 'Poner las chapas de lastre. Conectar la manguera con la retención y girar el barril a mano hasta el tope: la manguera no tiene que tirar ni pellizcarse.'],
  ['Prueba de a poco', 'Primero vacío, a mano. Después con 100 y 200 L: tiene que volver solo al apoyo. Recién entonces, el llenado completo, con todos a más de 3 m. Anotar a cuántos litros vuelca y corregir la altura del eje.']];
export const kgBastidor = PIEZAS.filter(p => p.paso <= 3 || ['mastil', 'roldana', 'guia', 'topeC'].includes(p.id)).reduce((s, p) => s + p.kg * p.cant, 0);
