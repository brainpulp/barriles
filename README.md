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
- Buffer a 15 cm del eje (40 en la variante acostada): resorte progresivo (hasta ×3) más amortiguador. Detrás, tope duro casi rígido (1,5·10⁶ N·m/rad). Al volver, apoyo de goma.

## Simplificaciones que quedan
- La superficie del agua es siempre plana: se inclina y se atrasa, pero no hace olas curvas ni salpica adentro.
- El agua se cuenta con inercia de cuerpo rígido más el chapoteo. El freno de las olas grandes es estimado; entre 0,3 y 2 casi no cambia el resultado.
- Para el caudal, la pendiente del agua se acota a 15°: si no, el envión del chapoteo se cuenta dos veces. El pico puede errar un 20 a 30 %.
- Son solo dibujo: la espuma, las pocas gotas, las olas de la pileta y la manguera, cuyo peso y resistencia no se cuentan.
- La fuerza máxima en el tope duro es orientativa. Las cargas del bastidor son cuentas de mano, en la pestaña Construcción.

## Supuestos
Interior 57,2 × 85 cm por barril (437 L al ras los dos), chapa de 15 kg por barril, lastre debajo del fondo.
Variante principal: barriles parados, uno a continuación del otro, eje 12 cm debajo de la mitad. Alternativa: acostados, uno encima del otro.

## Lo que muestra con los ajustes iniciales
- Empieza a inclinarse con 405 L, llega a 109°, quedan unos 4 L y vuelve solo. El vuelco dura 3,1 s.
- Caudal máximo: unos 480 L/s, con un golpe de unos 120 kg en la pileta.
- El buffer (de 84° a 110°, a 15 cm del eje) hace hasta 736 kg de fuerza entre los dos lados y no llega al tope duro.

## Construcción
- El 3D, la lista de materiales y la física salen de las mismas medidas (`herrajes.js`). Es el plano de los barriles parados; la variante acostada no tiene plano.
- Al barril no se le suelda nada: lo abraza una jaula de zunchos abulonados. Cada lado lleva una placa con muñón Ø40 y brazo, sobre rodamientos UCP208.
- Cada ajuste digital tiene su medida, y se puede escribir lo medido para cambiar la simulación:

| Ajuste | En el taller | Paso |
|---|---|---|
| Altura del eje | centro del eje al fondo, 600 a 850 mm | 25 mm, y fino 1,75 mm por vuelta |
| Inclinación previa | tornillo de apoyo M20, 0 a 10° | 0,3° por vuelta |
| Lastre | chapas de 1 kg | 1 kg |
| Inicio del buffer | tornillo de ataque M20, 75 a 94° | 1° por vuelta |
| Tope duro | tornillo M24, 100 a 116° | 0,5° por vuelta |
| Rigidez | agujero del amortiguador, 125 a 200 mm del eje | 10, 15, 20 o 27 N·m por grado |

- Buffer: un amortiguador de moto 110 por lado. Resorte, recorrido y freno son supuestos: medir los que se compren.
- **Orientativo.** Que lo valide un ingeniero o un herrero con experiencia antes de usarlo con agua y gente cerca. El bastidor va anclado siempre: solo con su peso el margen al vuelco es de 1,4.

Estado: tercera versión, 2026-12-20. Publicada.
