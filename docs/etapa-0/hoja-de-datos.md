# Dad Barber — Etapa 0: hoja de datos y textos

> Barbería **ficticia** para portafolio. Todo dato de esta hoja es inventado y está pensado para
> verse creíble. Lo marcado con **(supuesto)** se marcará con `data-assumed` en el código.
> Estado: **borrador para aprobación**.

---

## 1. Ficha del negocio

| Campo | Valor |
|---|---|
| Nombre | **Dad Barber** |
| Qué es | Barbería de barrio con reserva de citas en línea y venta de productos para cabello y barba |
| Dónde | **Barranco, Lima** (supuesto). Solo distrito, sin calle ni número |
| Para quién | Hombres y niños de Barranco, Chorrillos y Miraflores que quieren cortarse a una hora fija, sin hacer cola |
| Para quién no | Quien busca color, tintes, alisados o tratamientos químicos: no los hacemos |
| Qué hacen hoy en vez de esto | Llegan, ven el local lleno en hora punta y se van a otra barbería |
| Diferencia real | Eliges barbero y hora; llegas con un código y te sientas a tu hora |
| Límite (una admisión) | Cerrado los domingos. Sin color ni químicos |
| Enemigo | La cola en hora punta y el "¿quién sigue?" |
| Moneda | Soles (S/) |
| Pagos en el local | Efectivo, tarjeta, Yape y Plin |
| Teléfono / WhatsApp | Número de ejemplo guardado en configuración (`VITE_WA_NUMBER`); **no se imprime en la página**, solo se usa en los enlaces `wa.me` |
| Correo | `hola@dad-barber.example` (solo en `mailto:`, no impreso) |
| Redes | Ninguna (no se muestran íconos vacíos) |

### Historia (aprobada en idea, texto del cliente adaptado)

Idea del cliente: *todo gran barbero tuvo un maestro*. Tradición de las barberías antiguas,
disciplina y respeto por el oficio; técnica clásica con técnicas modernas.

Texto para la web (adaptado a hechos concretos):

> Todo barbero tuvo un maestro. Ernesto Quispe aprendió la navaja en una barbería antigua del
> Centro de Lima y abrió Dad Barber en 2009, con un solo sillón. Diego, Luis y Joaquín aprendieron
> el oficio con él: la misma toalla caliente y la misma navaja, y cada uno sumó su técnica de hoy,
> degradados, texturas y barba. En el local le dicen "Dad": es el que formó a los otros tres.
>
> **El oficio se aprende. El legado se construye.** *(línea de marca, la única de la web)*

### Horario (supuesto)

| Día | Horario |
|---|---|
| Lunes a viernes | 10:00 – 21:00 |
| Sábado | 9:00 – 21:00 |
| Domingo | Cerrado |

---

## 2. Barberos (4, supuesto)

> Las fotos serán de stock con licencia (sin presentarlas como personas reales en el README).

| # | Nombre | Rol | Especialidad (una línea) | Días que atiende |
|---|---|---|---|---|
| 1 | **Ernesto Quispe** | Maestro y fundador | Afeitado con navaja y toalla caliente, cortes clásicos con tijera | Lun–Vie |
| 2 | **Diego Quispe** | Barbero | Degradados bajos, medios y altos, con acabado a navaja | Lun–Sáb (libre jueves) |
| 3 | **Luis Arévalo** | Barbero | Tijera en cabello largo y texturizado | Mar–Sáb |
| 4 | **Joaquín Mendoza** | Barbero | Barba: perfilado, forma y mantenimiento | Lun–Sáb (libre miércoles) |

Opción "**El primero libre**": el sistema asigna al barbero disponible a esa hora.

---

## 3. Servicios (supuesto)

| Servicio | Duración | Precio | Detalle (≤ 25 palabras) |
|---|---|---|---|
| Corte clásico | 30 min | S/ 35 | Tijera y máquina, lavado rápido y peinado con el producto que prefieras. |
| Degradado | 45 min | S/ 40 | Bajo, medio o alto. Terminamos el contorno a navaja. |
| Corte y barba | 60 min | S/ 58 | Corte clásico o degradado, más perfilado de barba con toalla caliente. |
| Perfilado de barba | 30 min | S/ 27 | Forma, contorno a navaja y aceite al terminar. |
| Afeitado con navaja | 45 min | S/ 39 | Toalla caliente, espuma a brocha y dos pasadas de navaja. Bálsamo al final. |
| Corte infantil | 30 min | S/ 28 | Hasta 12 años. Un adulto se queda en el local. |
| Lavado y masaje capilar | 20 min | S/ 15 | Se suma a cualquier corte. Shampoo de la casa y 10 minutos de masaje. |

- Los horarios de la agenda se calculan en bloques de **15 min**.
- "Lavado y masaje" solo se puede reservar junto a otro servicio.

---

## 4. Productos (9, genéricos y sin marca, supuesto)

> Sin marca propia ni marcas reales: el nombre describe el producto.

| # | Producto | Categoría | Tamaño | Precio | Detalle | Stock demo |
|---|---|---|---|---|---|---|
| 1 | Pomada mate | Cabello | 100 g | S/ 45 | Fijación media, sin brillo. Se lava con agua. | 24 |
| 2 | Pomada brillo | Cabello | 100 g | S/ 42 | Base agua, fijación media y brillo alto. Para peinados hacia atrás. | 18 |
| 3 | Polvo texturizador | Cabello | 20 g | S/ 38 | Da volumen en la raíz. Se aplica en seco. | 15 |
| 4 | Shampoo diario | Cabello | 250 ml | S/ 36 | Para lavado diario, aroma a cedro. | 30 |
| 5 | Aceite para barba | Barba | 30 ml | S/ 48 | Jojoba y argán. Tres gotas después de la ducha. | 20 |
| 6 | Bálsamo para barba | Barba | 60 g | S/ 44 | Peina y fija la barba larga. Manteca de karité. | 12 |
| 7 | Shampoo para barba | Barba | 200 ml | S/ 39 | Limpia sin resecar la piel debajo de la barba. | 16 |
| 8 | Bálsamo after shave | Afeitado | 100 ml | S/ 40 | Sin alcohol. Calma la piel después de la navaja. | 14 |
| 9 | Peine de madera | Accesorios | 18 cm | S/ 22 | Peine de madera con diente ancho y fino. Para barba y cabello. | 40 |

Categorías para el filtro: **Cabello · Barba · Afeitado · Accesorios**.

Sin stock: la ficha dice "Agotado por ahora" y el botón de WhatsApp cambia a "Preguntar por WhatsApp".

---

## 5. Reglas de la reserva

| Regla | Valor |
|---|---|
| Anticipación mínima | 1 hora |
| Anticipación máxima | 30 días |
| Bloqueo temporal de la hora elegida | 5 minutos (contador visible) |
| Tolerancia de llegada | 10 minutos; después la cita se libera |
| Cancelar o cambiar | Por WhatsApp con el código, hasta 2 h antes; el personal la cancela desde el panel |
| Límite por cliente | 1 cita activa por teléfono por día |
| Pago | En el local (efectivo, tarjeta, Yape, Plin). La web no cobra |
| Código | `DB-` + 5 caracteres sin 0/O/1/I/L (ej. `DB-7K3Q9`) |
| Estados (panel) | Confirmada (al reservar) → Llegó → Completada · No asistió · Cancelada |
| Datos que se piden | Nombre, celular (9 dígitos, empieza en 9), correo opcional, nota opcional |

---

## 6. Voz

```
Voz: hechos sensoriales en segunda persona (copy-registers 7), con un movimiento de "lo que no hacemos" (10)
Pares: cercano, no confianzudo; seguro, no fanfarrón
Persona: "tú" para el cliente, "nosotros" para el oficio; el barbero por su nombre
Frases: 8 a 16 palabras; una larga por sección donde explica
Humor: solo en microtextos (404, sin horarios). Nunca en precios ni reserva
Palabras de la casa: sillón, cita, código, navaja, toalla caliente, maestro, oficio (siempre las mismas)
Nunca: "experiencia", "elevar", "único", "pasión", "calidad garantizada", signos de exclamación, preguntas como títulos
```

Acción principal (misma redacción en nav, hero, cierre y barra móvil): **Reservar cita**.

---

## 7. Textos por página

### 7.1 Inicio

**Hero: "La agenda de hoy"** (nuevo concepto)

Nada de foto grande con texto encima. El hero es **el tablero de turnos de la barbería**, como
la pizarra que se colgaba junto al espejo, pero en vivo. Ataca de frente el problema del proyecto:
en vez de llegar y ver el local lleno, ves en el primer segundo qué horas quedan hoy y con quién.

- Composición: el wordmark **DAD BARBER** enorme, cortado por el borde de la pantalla. Debajo, sobre
  una banda de madera, cuatro columnas, una por barbero (foto pequeña, nombre, especialidad) con
  sus **próximas 3 horas libres de hoy** como fichas tocables. A un costado, una foto vertical del
  sillón con luz cálida.
- Al tocar una ficha ("Diego · 16:30") se abre Reservar con el barbero y la hora ya elegidos.
- Si es domingo o ya cerró: las columnas muestran "Mañana desde las 10:00" con las horas del día siguiente.
- Animación de entrada: las fichas aparecen una por una, de izquierda a derecha, como si alguien
  escribiera los turnos en la pizarra (una sola vez, al cargar).
- H1: **Barbería con cita en Barranco, Lima**
- Sub: Corte desde S/ 35. Elige barbero y hora, y te sientas a tu hora aunque el local esté lleno.
- Botón: **Reservar cita**

**Visita** (pantalla 2)
- H2: Horario y cómo llegar
- Texto: También atendemos sin cita si hay un sillón libre. En hora punta, con cita no esperas.
- Horario (tabla de la sección 1) · Barranco, Lima · Botón: **Ver la zona** (OpenStreetMap, búsqueda del distrito)
- Línea de límite: Cerrado los domingos.

**Servicios (carta resumida)**
- H2: Servicios y precios
- Texto: Siete servicios, todos con la duración real que reservas en la agenda.
- Lista: los 7 servicios con duración y precio · Enlace: **Ver todos los servicios**

**Barberos**
- H2: Barberos y especialidades
- Texto: Un maestro y los tres barberos que formó. Al reservar ves solo las horas libres del que elijas.
- Tarjetas: nombre, especialidad, días · Botón en cada tarjeta: **Reservar con Diego** (etc.)

**Cómo funciona la reserva** (pasos numerados: aquí el orden es el contenido)
- H2: Tu cita en cuatro pasos
1. Elige el servicio.
2. Elige a tu barbero o "el primero libre".
3. Toca una hora libre. Te la guardamos 5 minutos.
4. Deja tu nombre y celular. Recibes tu código al instante.

**Productos**
- H2: Productos para cabello y barba
- Texto: Los mismos que usamos en el sillón. Los pides por WhatsApp y los recoges en la barbería.
- 4 destacados · Enlace: **Ver los productos**

**La historia** (momento tipográfico)
- H2: Un maestro y tres barberos
- Texto: la historia de la sección 1.
- La línea de marca en tipografía grande, palabra por palabra al hacer scroll dentro de la sección:
  *El oficio se aprende. El legado se construye.*

**Cierre**
- H2: Tu sillón en Barranco
- Texto: Reserva en un minuto y llega a tu hora.
- Botón: **Reservar cita**

**Footer**
- Dad Barber · Barranco, Lima · Horario
- Inicio · Servicios · Productos · Barberos · Reservar
- Privacidad · Términos · © 2026
- Créditos: "Fotografías vía Unsplash y Pexels" (enlace a la lista)

### 7.2 Servicios

- H1: **Servicios de barbería en Barranco**
- Sub: Siete servicios de 20 a 60 minutos. Pagas en el local, con efectivo, tarjeta, Yape o Plin.
- Carta: cada servicio con duración, precio, detalle y botón **Reservar este servicio**
- H2: Lo que no hacemos — Color, tintes, alisados ni químicos. Nos quedamos con tijera, máquina y navaja.
- H2: Preguntas frecuentes (ver 7.6)
- Cierre: **Reservar cita**

### 7.3 Productos

- H1: **Productos para cabello y barba**
- Sub: Nueve productos para el cuidado diario, desde S/ 22. Los pides por WhatsApp y los recoges en Barranco.
- Filtros: Todos · Cabello · Barba · Afeitado · Accesorios
- Tarjeta: foto, nombre, tamaño, precio
- **Ficha de producto**
  - Nombre, tamaño, precio, detalle, modo de uso
  - Cantidad: − 1 + (máx. el stock)
  - Subtotal en vivo: "Subtotal: S/ 90"
  - Botón: **Pedir por WhatsApp**
  - Nota bajo el botón: Coordinamos el pago y el recojo por WhatsApp.

**Mensaje de WhatsApp (producto)**
```
Hola Dad Barber, quiero pedir:
• Pomada mate 100 g × 2 = S/ 90
Nombre: ____
¿Cuándo puedo recogerlo?
```

### 7.4 Reservar

- H1: **Reserva tu cita en Dad Barber**
- Sub: Cuatro pasos, un minuto. Te guardamos la hora 5 minutos mientras completas tus datos.

**Paso 1 — Servicio**: lista con duración y precio. Botón: **Continuar**
**Paso 2 — Barbero**: 4 tarjetas + "El primero libre"
**Paso 3 — Fecha y hora**: calendario (domingos en gris: "Cerrado") + horas libres
- Sin horas ese día: "Diego no tiene horas libres el sábado. Prueba el domingo o elige a otro barbero."
- Al tocar una hora: "Te guardamos las 16:30 por 5:00" (contador)
- Si otro la toma antes: "Alguien acaba de reservar las 16:30. Estas siguen libres:" + 3 sugerencias
- Si vence el contador: "Se liberó tu hora. Elige otra o vuelve a tocar la misma si sigue libre."

**Paso 4 — Tus datos**
| Etiqueta | Error |
|---|---|
| Nombre | Escribe tu nombre para saber a quién llamar. |
| Celular | Escribe un celular de 9 dígitos que empiece en 9. |
| Correo (opcional) | Revisa el correo, falta la @ o el dominio. |
| Nota (opcional) | — |
- Límite: "Ya tienes una cita el sábado 14. Para cambiarla, escríbenos por WhatsApp con tu código."
- Botón: **Confirmar cita**

**Comprobante (ticket)**
- Título: Tu cita está reservada
- Código grande: `DB-7K3Q9`
- Servicio · Barbero · Fecha y hora · Precio · Barranco, Lima
- Texto: Muestra este código al llegar. Tienes 10 minutos de tolerancia.
- Botones: **Enviar a WhatsApp** · **Agregar al calendario**

**Mensaje de WhatsApp (cita)**
```
Hola Dad Barber, reservé una cita:
Código: DB-7K3Q9
Corte y barba con Diego
Sábado 14 de noviembre, 16:30
Nombre: ____
```

### 7.5 Barberos

(Reemplaza a "Mi cita" desde el 2026-11-10, a pedido del usuario: la página presenta a los cuatro barberos.)

- Una ficha por barbero: retrato, nombre, cargo, especialidad, días que atiende y su próxima hora libre.
- Ernesto primero, como maestro y fundador; luego Diego, Luis y Joaquín.
- Cada ficha lleva a Reservar con ese barbero ya elegido.
- Textos finales: se escriben y aprueban en la etapa de la página.

### 7.6 Preguntas frecuentes

- **¿Puedo ir sin cita?** Sí, si hay un sillón libre. En hora punta (sábado por la tarde) la espera puede pasar de una hora; con cita no esperas.
- **¿Qué pasa si llego tarde?** Te esperamos 10 minutos. Después liberamos la hora para quien está esperando.
- **¿Cómo cancelo?** Escríbenos por WhatsApp con tu código, hasta 2 horas antes.
- **¿Cómo pago?** En el local: efectivo, tarjeta, Yape o Plin.
- **¿Atienden niños?** Sí, hasta 12 años con el corte infantil. Un adulto se queda en el local.
- **¿Cómo recibo un producto?** Lo pides por WhatsApp y lo recoges en la barbería. Si necesitas envío, lo coordinamos por el mismo chat.

### 7.7 Microtextos

- 404: "Esta página no existe. Ni el maestro la encontró." + **Volver al inicio**
- Error del servidor en la reserva: "No pudimos guardar tu cita. Tu hora sigue guardada; inténtalo de nuevo."
- Sin conexión: "Parece que no hay conexión. Cuando vuelva, actualizamos las horas libres."

---

## 8. Panel de administrador (textos clave)

- Login: Correo · Contraseña · **Entrar al panel**. Error: "Correo o contraseña incorrectos."
- Aviso de cita nueva: "Cita nueva · DB-7K3Q9 · Corte y barba con Diego · sáb 14, 16:30"
- Secciones: Hoy · Agenda · Clientes · Barberos · Servicios · Productos · Pedidos por WhatsApp · Resumen
- Sin cuenta demo: el panel lo usa solo el dueño (decidido el 2026-11-16)

---

## 9. Estado

Aprobado (2026-11-10): distrito Barranco, barberos, precios y duraciones, reglas de la reserva.
Ajustado tras la revisión: historia del maestro, domingo cerrado, productos sin marca, hero "La agenda de hoy".
Por confirmar: el texto adaptado de la historia y el concepto del hero.
