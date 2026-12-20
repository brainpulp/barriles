# Barriles de desborde

Simulación 3D interactiva: dos barriles de 200 L se llenan por el fondo con el retorno del filtro de una pileta y vuelcan solos por su peso.

- **Ver:** https://brainpulp.github.io/barriles/ o abrir `index.html` con doble clic. Anda sin internet.
- **Física:** `src/fisica.js`. **Escena y controles:** `src/main.js`, `src/page.html`.
- **Armar de nuevo:** `node build.mjs` (usa three y esbuild de `../3d-calendar/node_modules`).
- **Pruebas:** `node test/fisica.test.mjs`; en navegador, `test/pantalla.mjs`.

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
- Derrame por la boca a `0,6·√(2gz)`, con el impulso que se lleva y su reacción.
- Buffer a 40 cm del eje: resorte progresivo (hasta ×3) más amortiguador. Detrás, tope duro casi rígido (1,5·10⁶ N·m/rad). Al volver, apoyo de goma.

## Simplificaciones que quedan
- La superficie del agua es siempre plana: se inclina y se atrasa, pero no hace olas curvas ni salpica adentro.
- El agua se cuenta con inercia de cuerpo rígido más el chapoteo. El freno de las olas grandes es estimado; entre 0,3 y 2 casi no cambia el resultado.
- Son solo dibujo: las gotas (con caudal y velocidad calculados), las olas de la pileta y la manguera, cuyo peso y resistencia no se cuentan.
- La fuerza máxima en el tope duro es orientativa. No se calcula la resistencia del bastidor.

## Supuestos
Interior 57,2 × 85 cm por barril (437 L al ras los dos), chapa de 15 kg por barril, lastre a la altura del fondo.
Variante principal: barriles parados, uno a continuación del otro, eje 12 cm debajo de la mitad. Alternativa: acostados, uno encima del otro.

## Lo que muestra con los ajustes iniciales
- Empieza a inclinarse con 384 L, llega a 108°, quedan 12 L y vuelve solo. El vuelco dura unos 4 s.
- El buffer (de 85° a 110°) hace hasta 241 kg de fuerza entre los dos lados, absorbe 72 J y no llega al tope duro.
- Si el buffer empieza antes (70°) con resorte blando, devuelve el tanque con unos 100 L adentro.

Estado: segunda versión, 2026-12-20. Publicada.
