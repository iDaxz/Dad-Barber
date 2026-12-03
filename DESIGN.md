# Dad Barber — Sistema de diseño

Documento derivado del sitio construido al cierre de la **Etapa 1 (Inicio)**, aprobada por el usuario el 2026-11-10. Describe lo que está en el código, no intenciones. Fuente de verdad de los valores: `frontend/src/index.css`.

## 1. Dirección

El canon de la barbería jugado en serio: interior oscuro, serif de alto contraste y **madera (nogal y roble) donde la categoría pone dorado**. Referencias de calidad: CRISP Barbershop y "Where Precision Meets". Nada de disfraces ni de negro con oro.

Tono: segunda persona, hechos concretos y sensoriales. Sin "experiencia", "elevar", "pasión" ni signos de exclamación. No se muestran reseñas, calificaciones, contadores ni premios: es un negocio ficticio y no existen.

## 2. Color

| Token | Valor | Uso |
|---|---|---|
| `ebano` | `#14100D` | Fondo base, hero, barberos, footer |
| `humo` / `humo-2` | `#1E1814` / `#29211B` | Superficies (productos, marcos de foto en carga) |
| `nogal` / `nogal-2` | `#5A3A24` / `#4A2F1D` | Bandas de madera, tarjeta "N productos más", "DAD" en sombra |
| `roble` / `roble-2` | `#C9A57B` / `#DCBD96` | Botón principal, cursivas destacadas, estados activos |
| `laton` | `#B08A4A` | Solo filetes, marcos, rombos y etiquetas en versalitas |
| `crema` / `crema-2` | `#F1E8DA` / `#E6DAC7` | Texto sobre oscuro; fondo de la carta de servicios y de "Cómo reservar" |
| `tinta` | `#1E1A16` | Texto sobre crema y sobre el botón roble |
| `piedra` | `#A99B88` | Texto secundario |
| `libre` | `#2F6B4A` | Solo el estado "libre" de la agenda |

Reglas: el latón nunca rellena superficies grandes; el verde solo significa "libre"; las secciones crema son las únicas pausas claras de la página.

## 3. Tipografía

| Rol | Familia | Uso |
|---|---|---|
| Marca | **Cinzel Decorative** 700 (`font-deco`) | "DAD / BARBER" del hero, "DAD" en sombra de Barberos, nombre gigante del footer |
| Display | **Bodoni Moda** variable (`font-display`) | Títulos, nombres, frases en cursiva |
| Texto | **Hanken Grotesk** variable (`font-sans`) | Cuerpo, botones, etiquetas |
| Datos | **JetBrains Mono** variable (`font-mono`) | Precios, minutos, horas, códigos `DB-XXXXX` (`tabular-nums`) |

Etiquetas: Hanken 0.65–0.75rem, seminegrita, mayúsculas, tracking 0.2–0.3em, en latón o roble. Títulos con `text-wrap: balance`; párrafos con `text-wrap: pretty`.

## 4. Forma y espacio

- Esquinas rectas en todo (botones, tarjetas, marcos). Lo único redondo son los puntos de estado.
- Filetes de 1px en latón (`laton/25` a `laton/75`), rombos de 6px rotados 45° como ornamento, líneas de puntos (`border-dotted`) como guía entre nombre y precio u hora.
- Contenedor: `max-w-[90rem]`, márgenes laterales 16 / 32 / 48 px (móvil / sm / lg). Secciones con `py-24` → `sm:py-32`.
- Objetivos táctiles de al menos 44px (`min-h-11`); botones principales de 48px (`min-h-12`).

## 5. Componentes

- **Botón principal:** fondo roble, texto tinta, seminegrita, sin radio; hover `roble-2`, presión `translate-y-px`.
- **Botón secundario:** borde (`roble/50` sobre oscuro, `tinta` sobre crema), relleno al pasar el cursor.
- **Marco de latón** (aprendices): borde fino alrededor de toda la tarjeta, esquinas en "L" desplazadas 8px y rombos a media altura. Al pasar el cursor o enfocar se abre 10px hacia afuera y se aclara.
- **Línea de carta:** nombre en Bodoni, puntos en roble hasta el precio en mono; debajo, minutos en mono y detalle.
- **Letrero de madera / tarjeta nogal:** superficie `nogal` con contenido crema y enlace en `roble-2`.
- **`Photo`** (`components/ui/Photo.tsx`): marco con brillo de carga cálido hasta que llega la imagen; luego fundido con leve zoom de salida.
- **`Reveal`** (`components/ui/Reveal.tsx`): entrada al hacer scroll, sube 18–70px y aparece una vez.

## 6. Movimiento

- Curva base `cubic-bezier(0.16, 1, 0.3, 1)` (`ease-out-expo`); vuelo del nombre `cubic-bezier(0.65, 0, 0.2, 1)`.
- **Intro de carga:** fondo ébano, el logo al centro (el emblema baja, "DAD BARBER" sube desde una ranura, "DESDE 2026" aparece debajo) y una línea de latón que avanza con la carga real (tipografías y la foto del hero; mínimo 2s, máximo 4s). Al terminar, emblema y nombre vuelan al menú con `layoutId` compartidos (`marca-emblema`, `marca-nombre`); el fondo se funde; los enlaces del menú aparecen al aterrizar. Una vez por sesión (`sessionStorage`).
- Capas: barra móvil `z-30` < intro `z-50` < menú `z-60` < logo en vuelo `z-71`.
- Poste de barbero: franjas que suben en bucle de 6s.
- Historia: la frase de marca se ilumina palabra por palabra con el scroll.
- **Reducir movimiento:** sin intro, sin entradas, poste y brillo de carga quietos.

## 7. Composición de Inicio

1. **Hero** (rehecho el 2026-11-11 a pedido del usuario): video de fondo a pantalla completa (`public/video/hero-corte-barba.mp4`, Mixkit 43222 "Barber cutting the hair of a bearded man", licencia libre de Mixkit, 720p, 5.2 MB; póster `img/hero-video-poster.jpg`) con velo ébano abajo a la izquierda. Sin botones ni horario: titular "La esencia de siempre, / una nueva versión de ti." (segunda línea en cursiva roble-2) entrando palabra por palabra tras la intro, en un bloque compacto a la izquierda (máx. 66rem; 4 líneas en escritorio), y debajo: "Date un rato para ti. Sales viéndote bien y sintiéndote todavía mejor." Sin línea divisoria, sin "Conócenos" y sin botón de pausa (pedido del usuario). Con reduce-motion o ahorro de datos solo se muestra el póster; fuera de pantalla el video se pausa. El menú va en crema sobre el hero.
2. **Servicios:** carta impresa sobre crema, "SERVICIOS" entre adornos, dos columnas con puntos hasta el precio y el poste al centro.
3. **Barberos:** sin título visible. Ernesto grande sobre "DAD" en sombra (el retrato se funde con `mix-blend-lighten`), línea de latón que baja a los tres aprendices en marcos; la especialidad aparece al pasar el cursor (siempre visible en táctil).
4. **El afeitado con navaja** (2026-11-11, pedido del usuario): movimiento horizontal atado al scroll. La sección se queda fija (sticky) y se ve un paso a la vez, a todo el ancho (foto a un lado, 01/04 + título + texto al otro; en celular foto arriba). Cada paso se detiene para leerse y luego la tira se desliza a la izquierda; solo los 4 pasos (el cierre con precio se quitó a pedido del usuario), una pantalla de scroll por paso. Con reduce-motion, diapositivas con scroll horizontal y snap.
5. **Cómo reservar:** banda crema con la demo de las cuatro pantallas.
6. **Productos:** tres destacados con foto propia (pomada mate, aceite y bálsamo para barba).
7. **Historia** ("Nuestra historia", texto del dueño del 2026-11-11, ya no habla de los barberos): contada con el scroll. La sección mide ~5 pantallas y su contenido queda fijo (sticky); cada tramo pasa un capítulo (La idea: brocha; El oficio: navaja; Los de antes: barbero conversando; El nombre: puerta; Hoy: póster del video, título en cursiva roble-2 y enlace "Reserva tu cita"). Movimiento vertical atado al scroll (pedido del usuario): fotos y textos son dos carretes que suben juntos y se detienen en cada capítulo para leerlo. Sin indicador de recorrido (pedido del usuario): el nombre del capítulo va en latón, pequeño, encima de su título. Con reduce-motion se muestra como lista estática.
8. **Footer** (al estilo CRISP): cuatro columnas finas, "DAD BARBER" de borde a borde, líneas verticales en todo el bloque.

Reglas que vienen de pedidos del usuario: ninguna sección repite el esquema "foto grande a un lado, texto grande al otro"; el hero no lleva franjas en movimiento ni la frase "La esencia de siempre…"; la sección tras el hero no habla de reservas ni de horarios.

## 8. Accesibilidad

WCAG 2.2 AA: enlace "Saltar al contenido", foco visible en roble (2px, separación 3px) en todo elemento interactivo, tarjetas de barbero enfocables con `aria-label` completo, textos alternativos en español, `prefers-reduced-motion` respetado, objetivos táctiles de 44px.

## 9. Procedencia de las imágenes

Todas son fotos de stock con licencia Unsplash, con créditos listados en el footer ("Fotografías vía Unsplash"). Fuente en código: `PHOTO_CREDITS` en `frontend/src/data/shop.ts`.

| Archivo | Autor | Fuente | Tratamiento |
|---|---|---|---|
| `barbero-ernesto.webp` | Omar Abozeid | unsplash.com/photos/xkct3wNsPC0 | Recorte 4:5 |
| `barbero-diego.webp` | mehdi pezhvak | unsplash.com/photos/43AUR3OGt3I | Recorte 4:5 |
| `barbero-luis.webp` | Hanif Castle | unsplash.com/photos/JVH7q7lxyjY | Recorte 4:5 |
| `barbero-joaquin.webp` | khaled elshamy | unsplash.com/photos/_Ty7VRTlzE8 | Recorte 4:5 |
| `historia-puerta.webp` | Ten | unsplash.com/photos/4y50IXfnaIo | — |
| `ritual-toalla.webp` | Jonathan Cooper | unsplash.com/photos/Nh-A851W2ro | — |
| `ritual-brocha.webp` | Gaman Alice | unsplash.com/photos/dqwMAIGOIQA | — |
| `ritual-navaja.webp` | Antonio Reynoso | unsplash.com/photos/1Ig9rw7aC5g | — |
| `ritual-balsamo.webp` | Tá Focando | unsplash.com/photos/1VTQaaI0HP8 | — |
| `producto-pomada-mate.webp` | Apothecary 87 | unsplash.com/photos/hivCY_lySUI | — |
| `producto-aceite-barba.webp` | Christin Hume | unsplash.com/photos/0MoF-Fe0w0A | — |
| `producto-balsamo-barba.webp` | Lance Reis | unsplash.com/photos/bJWoBbOv2gw | Redimensionada a 800×1000; sin marca visible |
| `producto-peine-madera.webp` | Laura Luna | unsplash.com/photos/N4NUsU3D5Ag | Recorte 4:5; sin marca |
| `producto-shampoo-barba.webp` | Sixteen Miles Out | unsplash.com/photos/3R6NdOhAMP8 | Recorte 4:5; botella sin etiqueta |
| `producto-after-shave.webp` | Anna Khromova | unsplash.com/photos/-0HOlq0IdEU | Recorte 4:5; sin marca |
| `servicio-*.webp` (7) | ver `PHOTO_CREDITS` | Unsplash | Reservadas para la página Servicios |

## 10. Panel de administración (Etapa 6, parte 1)

Ruta `/panel`, fuera de la intro y del menú público. Herramienta de uso diario, así que va **clara**: fondo crema, texto tinta, menú lateral ébano (en celular, barra arriba y pestañas abajo).
- **Entrar:** foto de la puerta + formulario sobre ébano (Correo · Contraseña · "Entrar al panel").
- **Hoy:** día con flechas; resumen (Citas, Por atender, En el local, A cobrar); filtro por barbero; filas por hora con estado y el siguiente paso como botón tinta (Confirmar → Llegó → Completar); línea nogal con la hora actual.
- **Agenda:** semana lunes–sábado, un carril por barbero que atiende ese día (inicial arriba), bloques ubicados por hora; en celular, un día a la vez.
- **Estados:** Confirmada (tinta; toda cita nueva entra así, sin paso "pendiente"), Llegó (roble), Completada (tenue con check), No asistió / Cancelada (tachadas). El verde sigue reservado para "libre".
- **Detalle:** ventana emergente al centro en escritorio (dos columnas: quién y cuándo con WhatsApp, Llamar, Correo y nota; a la derecha los datos con el total) y hoja que sube desde abajo en celular. Cambio de estado fijo abajo. Fondo oscurecido, Esc o tocar fuera la cierra, el foco no sale de la ventana.
- **Avisos:** campana con contador (también en el título de la pestaña) y aviso flotante ébano cuando entra una cita (Server-Sent Events).

## Logo

`src/components/Logo.tsx`: el logo del cliente (visual-ferences/LOGO-DADBARBER.png) vectorizado en tres piezas que comparten coordenadas: `Emblema` (sombrero de copa, bigote y tijeras), `NombreMarca` ("DAD BARBER") y `Desde` ("DESDE 2026"), más `LogoCompleto`. Todo en `currentColor`: crema sobre ébano, tinta sobre crema; nunca otro color ni efectos.

- **Siempre en vertical:** emblema arriba, nombre abajo, centrados (como el original).
- **Menú:** emblema 32–36px de alto con el nombre debajo.
- **Intro:** logo completo al centro.
- **Footer:** emblema arriba y el nombre de borde a borde.
- **Panel:** emblema, nombre y "Panel" apilados en el menú lateral; en la entrada, emblema y nombre.
- **Productos sin foto:** emblema + nombre pequeños en roble/50.
- **Favicon:** emblema crema sobre ébano (`public/favicon.svg`).

## 11. Pendiente para etapas siguientes

- Páginas Servicios, Productos y **Barberos** (Etapa 4); Reservar (Etapa 5); panel de administración.
- Variante de paleta con más presencia de madera, si se pide.
