# Barriles de desborde

Simulación 3D interactiva: dos barriles de 200 L se llenan por el fondo con el retorno del filtro de una pileta y vuelcan solos por su peso.

- **Ver:** https://brainpulp.github.io/barriles/ o abrir `index.html` con doble clic. Anda sin internet.
- **Dos pestañas:** Simulación y Construcción (ajustes medidos, soldaduras, armado, cargas, materiales).
- **Física:** `src/fisica.js`. **Escena y controles:** `src/main.js`, `src/page.html`. **Agua que cae:** `src/chorro.js`.
- **Construcción:** `src/herrajes.js` (medidas, piezas, pesos y conversión de cada ajuste), `src/modelo.js` (3D), `src/construccion.js` (panel).
- **Armar de nuevo:** `node build.mjs` (usa three y esbuild de `../3d-calendar/node_modules`).
- **Pruebas:** `node test/fisica.test.mjs`; en navegador, `test/pantalla.mjs`, `test/construccion.mjs` y `test/ver.mjs`.

## Qué era atajo en la primera versión
- Real: el giro (torque, inercia con agua, roce) y el centro de masa del agua, cortando el cilindro inclinado.
- Atajo: el agua se ponía horizontal al instante. Las olas eran un dibujo y no empujaban al tanque.
- Atajo: los topes frenaban el giro de golpe, con un rebote fijo del 18 %, sin fuerza calculada.
- Atajo: el chorro de arriba y las gotas eran solo dibujo.

## Qué se calcula ahora
Dos cuerpos acoplados: el tanque (θ) y la superficie del agua (ψ), más el volumen. β = ψ − θ es la pendiente del agua.

- Energía cinética `½(It+Il)ω² + A·ω·ψ' + ½B·ψ'²` y potencial de los pesos. De ahí salen las dos ecuaciones (Lagrange), integradas con Runge-Kutta 4. Paso de 1 ms en movimiento y 4 ms en reposo.
- Centro, inercia y superficie del agua: geometría del cilindro cortado, en cualquier ángulo.
- El agua vuelve a la horizontal con `ρ·g·J·sen β`. Su inercia `B` se ajusta a la frecuencia teórica del tanque cilíndrico.
- Derrame por la boca abierta como vertedero: `Q = 1,705·∫h^1,5·ds` sobre el borde (caudal crítico). Boca hacia abajo: toda la sección a `√(2gz)`, con coeficiente de 0,577 a 0,95. El caudal es una variable más y tarda en acelerarse. Se lleva masa e impulso, y empuja al tanque por reacción.
- El agua que cae es una malla continua (`src/chorro.js`): secciones de la boca con `área × velocidad = Q` que caen por gravedad. «Golpe en la pileta» = masa que llega por segundo × velocidad.
- Barriles parados: se suma el peso real de la jaula, los brazos y el lastre debajo del fondo (`jaula()` en `herrajes.js`).
- Tope blando: **soga con contrapeso**, una por lado. Al volcar, el brazo recoge soga (distancia al amarre × ángulo). Primero se come la holgura; después levanta el contrapeso: torque `2·m·g·r`, y el peso que sube suma `2·m·r²` a la inercia. La soga estira 15 mm hasta tomar todo el peso y la roldana pierde un 8 %. Cuando el contrapeso llega al final de su recorrido, tope duro casi rígido (1,5·10⁶ N·m/rad). Al volver, apoyo de goma.

## Simplificaciones que quedan
- La superficie del agua es siempre plana: se inclina y se atrasa, pero no hace olas curvas ni salpica adentro.
- El agua se cuenta con inercia de cuerpo rígido más el chapoteo. El freno de las olas grandes es estimado; entre 0,3 y 2 casi no cambia el resultado.
- Para el caudal, la pendiente del agua se acota a 15°: si no, el envión del chapoteo se cuenta dos veces. El pico puede errar un 20 a 30 %.
- Son solo dibujo: la espuma, las pocas gotas, las olas de la pileta y la manguera, cuyo peso y resistencia no se cuentan.
- La soga se cuenta como si se enrollara sobre un arco con radio igual a la distancia al amarre. En el 3D, el recorrido de la soga es un esquema; la altura del contrapeso sale de la física.
- La fuerza máxima en el tope duro es orientativa. Las cargas del bastidor son cuentas de mano, en la pestaña Construcción.

## Supuestos
Interior 57,2 × 85 cm por barril (437 L al ras los dos), chapa de 15 kg por barril, lastre debajo del fondo.
Variante principal: barriles parados, uno a continuación del otro, eje 12 cm debajo de la mitad. Alternativa: acostados, uno encima del otro.

## Lo que muestra con los ajustes iniciales
- Empieza a inclinarse con 405 L, llega a 118°, quedan unos 1,5 L y vuelve solo.
- Caudal máximo: unos 480 L/s, con un golpe de unos 100 kg en la pileta.
- La soga se tensa a los 84° y el contrapeso sube hasta los 118°. Tira hasta unos 108 kg entre los dos lados (el peso más el arranque) y no llega al tope duro.

## Construcción
- El 3D, la lista de materiales y la física salen de las mismas medidas (`herrajes.js`). Es el plano de los barriles parados; la variante acostada no tiene plano.
- Al barril no se le suelda nada: lo abraza una jaula de zunchos abulonados. Cada lado lleva una placa con muñón Ø40 y brazo, sobre rodamientos UCP208.
- Cada ajuste digital tiene su medida, y se puede escribir lo medido para cambiar la simulación:

| Ajuste | En el taller | Paso |
|---|---|---|
| Altura del eje | centro del eje al fondo, 600 a 850 mm | 25 mm, y fino 1,75 mm por vuelta |
| Inclinación previa | tornillo de apoyo M20, 0 a 10° | 0,3° por vuelta |
| Lastre | chapas de 1 kg | 1 kg |
| Contrapeso (provisorio: 50 kg por lado) | balde con hormigón, pesado con balanza de gancho | 1 kg |
| Recorrido del contrapeso (provisorio: 300 mm) | tope en la guía, agujeros cada 50 mm | 50 mm, y suplementos de 10 |
| Holgura de la soga (provisorio: 690 mm) | nudo o tensor en el ojal del brazo | 5 a 10 mm |
| Distancia del eje al amarre (provisorio: 500 mm) | agujero del ojal en la cola del brazo, 300 a 540 mm | 40 mm |

- **Soga y contrapeso (reemplazan al resorte y amortiguador).** Por lado: mástil de 50 × 50 sobre el poste de topes con una roldana de Ø120, dos guías de 40 × 40, el contrapeso, un tope en la guía (es el tope duro), un bulón de ojo en el brazo y soga de poliéster de 12 mm. La lista de corte de la pestaña Construcción calcula el largo de la soga y de las guías según los ajustes.
- **Los cuatro valores de la soga son provisorios**: elegidos para que el barril vacíe y vuelva solo sin tocar el tope duro. Confirmarlos en obra con el barril vacío y después con agua.
- **Orientativo.** Que lo valide un ingeniero o un herrero con experiencia antes de usarlo con agua y gente cerca. El bastidor va anclado siempre: solo con su peso el margen al vuelco es de 1,4.

Estado: cuarta versión (soga con contrapeso), 2026-12-20. Publicada.
