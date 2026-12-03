# Dad Barber · API (Etapa 3)

Spring Boot 4 · Java 21 · PostgreSQL (Supabase en la nube, PostgreSQL embebido en local) · Flyway.

## Correr en local (sin cuenta ni Docker)

```bash
cd backend
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

- Perfil por defecto **`local`**: levanta un PostgreSQL 17 real embebido en el puerto `54329`, con los datos en `backend/.localdb/` (no se versiona). Para empezar de cero, borra esa carpeta con la app detenida.
- La API queda en `http://localhost:8080/api`. Salud: `GET /actuator/health`.
- Pruebas: `./mvnw test` (usan su propia base embebida, nueva en cada ejecución).

## Conectar Supabase

1. Entra a [supabase.com](https://supabase.com), crea una cuenta y un **New project**:
   - Nombre: `dad-barber`. Región: la más cercana (por ejemplo *South America (São Paulo)*).
   - Elige una contraseña de base de datos y guárdala: no se vuelve a mostrar.
2. Cuando el proyecto esté listo, pulsa **Connect** (arriba) → **Session pooler** → pestaña **JDBC**. Usa el *Session pooler* (puerto 5432): funciona por IPv4 y con Flyway.
3. Copia `backend/.env.example` como `backend/.env` y completa:
   ```
   DB_URL=jdbc:postgresql://aws-0-<región>.pooler.supabase.com:5432/postgres?sslmode=require
   DB_USER=postgres.<referencia-del-proyecto>
   DB_PASSWORD=<tu contraseña>
   ```
   `.env` está en `.gitignore`: la contraseña no se sube al repositorio.

   Errores comunes al copiar desde Supabase:
   - La URL debe empezar con un solo `jdbc:postgresql://` (Supabase a veces lo muestra ya con `jdbc:`; no lo dupliques).
   - No pongas usuario ni contraseña dentro de la URL: van en `DB_USER` y `DB_PASSWORD`.
   - Puerto **5432** (Session pooler). El 6543 es el Transaction pooler y no funciona bien con Flyway ni Hibernate.
   - La contraseña es la de la **base de datos** del proyecto (Project Settings → Database), no la de tu cuenta.
4. Arranca con el perfil de Supabase:
   ```bash
   SPRING_PROFILES_ACTIVE=supabase ./mvnw spring-boot:run
   # PowerShell: $env:SPRING_PROFILES_ACTIVE="supabase"; .\mvnw.cmd spring-boot:run
   ```
   Flyway crea las tablas y carga los datos aprobados en el primer arranque.

## Modelo de datos

| Tabla | Qué guarda |
|---|---|
| `horario_local` | Horario por día (ISO 1 = lunes). Domingo sin fila = cerrado |
| `barbero`, `barbero_dia` | Los cuatro barberos y los días que atiende cada uno |
| `servicio` | Siete servicios; `complemento` = solo junto a otro (lavado y masaje) |
| `producto` | Nueve productos, con stock |
| `bloqueo` | Hora apartada 5 minutos mientras el cliente completa sus datos |
| `reserva` | Citas con código `DB-XXXXX` y estado |

**Doble agendamiento imposible.** La restricción `reserva_sin_cruce` (`EXCLUDE USING gist`, extensión `btree_gist`) impide en la propia base que un barbero tenga dos citas activas que se crucen. Además, apartar y confirmar bloquean la fila del barbero (`SELECT … FOR UPDATE`), así que de varios clientes que piden la misma hora a la vez solo uno se la queda (lo prueba `AgendaTest`).

## API

Todas las horas son de Lima (`America/Lima`). Los errores llegan como `ProblemDetail` con el texto para el cliente en `detail` y, en formularios, un mensaje por campo en `campos`.

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/horario` | Días abiertos con hora de apertura y cierre (`HH:mm`) |
| GET | `/api/barberos`, `/api/barberos/{id}` | Barberos activos, con especialidad y días |
| GET | `/api/servicios` | Servicios con minutos y precio |
| GET | `/api/productos`, `/api/productos/{id}` | Productos (`disponible` = hay stock) |
| GET | `/api/disponibilidad?fecha=2026-11-17&servicio=degradado[&extra=lavado-masaje][&barbero=diego]` | Horas libres (`HH:mm`) por barbero |
| POST | `/api/reservas/bloqueos` | Aparta una hora 5 minutos. Cuerpo: `{servicio, extra?, barbero \| "primero-libre", inicio: "2026-11-17T10:30"}` |
| DELETE | `/api/reservas/bloqueos/{token}` | Libera la hora apartada |
| POST | `/api/reservas` | Confirma. Cuerpo: `{token, nombre, celular, correo?, nota?}` → ticket con `codigo` |

### Reglas aplicadas (hoja de datos, sección 5)

- Bloques de 15 minutos dentro del horario del local y de los días del barbero.
- Mínimo 1 hora de anticipación; máximo 30 días.
- La hora apartada dura 5 minutos; luego se libera sola.
- Una cita activa por celular por día.
- "Lavado y masaje" solo se reserva junto a otro servicio; el precio y la duración se suman.
- Celular de 9 dígitos que empieza en 9; correo y nota opcionales.
- Estado inicial `CONFIRMADA`: la reserva ya cuenta como confirmada (no hay estado pendiente).

Las reglas se ajustan en `application.properties` (prefijo `barberia.`).

## Pendiente para etapas siguientes

- Panel de administración: agenda del día, cambio de estado de citas, notificación en tiempo real de reservas nuevas.
- Conectar el frontend (páginas Servicios, Productos, Barberos y Reservar) a esta API.
- Despliegue (Render o Railway).
