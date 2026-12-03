# Dad Barber

Web de una barbería de Lima, con reservas en línea y un panel para el dueño. El negocio es ficticio: es un proyecto de portafolio, pero está hecho como si fuera a usarse de verdad, con horarios reales, choques de citas imposibles y precios en soles.

![Portada de la web](docs/capturas/portada.jpg)

## Qué hace

**La web pública**

- Portada con los servicios, el ritual del afeitado paso a paso y la historia del local.
- Servicios, barberos y productos, todo leído desde la base de datos.
- **Reservar en 4 pasos:** servicio, barbero, día y hora, y datos del cliente. Solo se ofrecen horas que de verdad están libres, según el horario del local, los días de cada barbero y las citas ya tomadas. Al terminar, el cliente recibe un código como `DB-7KQ2M`.
- **Pedir productos por WhatsApp:** el cliente elige el producto y la cantidad, y se abre WhatsApp con el mensaje ya escrito. Si está agotado, el mensaje pregunta cuándo vuelve.

**El panel del dueño** (`/panel`)

- **Hoy:** las citas del día en orden de hora, con lo que falta atender y lo que se espera cobrar. Cada cita se marca con un toque como «Llegó», «Completada» o «No asistió».
- **Agenda:** la semana de lunes a sábado, con una columna por barbero para que las citas a la misma hora no se tapen.
- **Avisos en vivo:** cada reserva y cada pedido nuevo aparece al instante en el panel y, si se configura, también llega por WhatsApp al celular del local.
- **Pedidos:** el cliente pide un producto desde su ficha dejando nombre y celular; el pedido se guarda con un código (PD-4K7Q2) y luego se abre WhatsApp con ese código para coordinar pago y recojo. En el panel pasa de «Por atender» a «Separado» (sale del stock de la web) y a «Entregado»; si se cancela uno separado, vuelve al stock. Botón para responderle por WhatsApp con el mensaje listo.
- **Clientes:** salen solos de las reservas (un cliente = un celular). Buscador, grupos útiles (con cita, frecuentes, no vuelven, faltaron, sin marcar) y una ficha con WhatsApp y llamada, próxima cita, con quién se atiende y qué pide, y todo su historial, también sus pedidos de productos. Avisa si tiene citas pasadas sin marcar.
- **Resumen:** cómo va la barbería en la semana, el mes o el mes pasado, comparado con el mismo tramo del período anterior: lo que entró (citas completadas + pedidos entregados), citas atendidas, faltas, clientes nuevos y los que volvieron, citas y ganancia por barbero, servicios más reservados, productos vendidos y los días más llenos. Avisa si hay citas pasadas sin marcar, porque no suman.
- **Barberos:** el equipo como fichas con su retrato, días que atiende y citas de hoy. Cada perfil se edita con una vista previa de cómo sale en la web y en Reservar; se puede subir la foto del barbero (el navegador la achica y se guarda en la base de datos), ocultarlo y cambiar el orden. Si se le quitan días con citas ya tomadas, avisa cuántas son.
- **Servicios y Productos:** agregar, editar precios y stock, ocultar de la web y cambiar el orden.

![Panel: servicios](docs/capturas/panel-servicios.jpg)

## Stack

| Parte | Tecnología |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Motion |
| Backend | Java 21+, Spring Boot 4 (Web MVC, Data JPA, Security, Validation) |
| Base de datos | PostgreSQL en Supabase; migraciones con Flyway |
| En local | PostgreSQL embebido: arranca solo, sin Docker ni cuentas |

## Decisiones técnicas

- **Dos citas no pueden cruzarse, lo garantiza la base de datos.** Una restricción de exclusión de PostgreSQL (`reserva_sin_cruce`) impide que un barbero tenga dos citas que se pisen, aunque dos personas reserven en el mismo segundo.
- **La hora queda apartada mientras el cliente escribe.** Al elegir la hora se aparta por 5 minutos; si otro cliente intenta tomarla, ya no le aparece.
- **Horas en la zona de Lima.** En la base se guarda la hora en UTC y todo se calcula en `America/Lima`, para que no haya citas corridas una hora.
- **Panel protegido.** Sesión con cookie `HttpOnly`, protección CSRF en todo lo que cambia datos, contraseñas con BCrypt y bloqueo de 15 minutos tras 5 intentos fallidos con el mismo correo.
- **No se borra lo que tiene historia.** Un servicio o producto se oculta, no se elimina: las citas pasadas siguen apuntando a él.
- **Errores en lenguaje claro.** La API responde con [ProblemDetail](https://www.rfc-editor.org/rfc/rfc9457) y un mensaje listo para mostrar, con el error de cada campo de los formularios.

## Cómo levantarlo en local

Necesitas **Java 21 o superior** y **Node 20.19 o superior**.

**1. La API**

```bash
cd backend
cp .env.example .env    # y completa PANEL_ADMIN_CORREO y PANEL_ADMIN_CLAVE
./mvnw spring-boot:run  # en Windows: mvnw.cmd spring-boot:run
```

Arranca en `http://localhost:8080` con una base PostgreSQL local que se crea sola en `backend/.localdb`, con los datos de ejemplo ya cargados. Los datos de Supabase del `.env` solo se usan con el perfil `supabase`:

```bash
SPRING_PROFILES_ACTIVE=supabase ./mvnw spring-boot:run
```

**2. La web**

```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. Las llamadas a `/api` pasan a la API del paso 1. Para entrar al panel, ve a `/panel` con el correo y la clave que pusiste en el `.env`.

## Variables de entorno

Van en `backend/.env`, que no se sube al repositorio. La plantilla con explicaciones está en [`backend/.env.example`](backend/.env.example).

| Variable | Para qué | ¿Obligatoria? |
| --- | --- | --- |
| `PANEL_ADMIN_CORREO`, `PANEL_ADMIN_CLAVE` | La cuenta del panel. Se crea o actualiza al arrancar. | Para usar el panel |
| `PANEL_ADMIN_NOMBRE` | Nombre que se ve en el panel | No |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Conexión a Supabase | Solo con el perfil `supabase` |
| `FRONTEND_ORIGINS` | Dominios de la web que pueden llamar a la API | En producción |
| `CALLMEBOT_TELEFONO`, `CALLMEBOT_APIKEY` | Aviso por WhatsApp de cada cita nueva | No (vacío = apagado) |
| `COOKIE_SEGURA` | `true` en producción con HTTPS | En producción |

En el frontend, `VITE_API_URL` indica la dirección de la API cuando no está en el mismo dominio.

## Pruebas

```bash
cd backend
./mvnw test
```

45 pruebas de integración contra una base PostgreSQL real (embebida). Cubren:

- que no se puedan cruzar citas ni reservar fuera de horario, y que cada celular tenga una sola cita por día;
- que la hora apartada venza a los 5 minutos;
- la entrada al panel y el bloqueo por intentos fallidos;
- que sin token CSRF no se guarde nada;
- el cambio de estado de las citas;
- los avisos de cita nueva;
- la edición de barberos (con la subida de fotos), servicios y productos;
- la ficha de clientes armada desde sus citas;
- los pedidos de productos: código, avisos, tope por celular y el stock al separar, entregar y cancelar;
- las cuentas del resumen (ingresos, faltas, clientes nuevos, por barbero y por día).

## Estructura

```
backend/    API en Spring Boot
  src/main/java/pe/dadbarber/
    agenda/     disponibilidad, reservas, códigos
    catalog/    servicios, productos, barberos, horario
    panel/      cuentas, citas y catálogo del panel
    avisos/     avisos en vivo y WhatsApp
    web/        endpoints REST
  src/main/resources/db/migration/   migraciones Flyway (V1 a V10)
frontend/   web en React
  src/pages/        páginas públicas
  src/pages/panel/  panel del dueño
docs/       hoja de datos del negocio y capturas
```

## Créditos

Las fotos son de [Unsplash](https://unsplash.com) y el video de la portada es de [Mixkit](https://mixkit.co), con sus licencias gratuitas. Las personas que aparecen no son los barberos: los nombres y las descripciones son inventados. La lista completa de autores está en el pie de la web y en [`frontend/src/data/shop.ts`](frontend/src/data/shop.ts).
