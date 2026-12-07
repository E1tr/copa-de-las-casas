# Copa de las Casas 🏆

Aplicación web *mobile-first* construida con **Next.js App Router**, **Tailwind CSS**, **MongoDB Atlas (Mongoose)** y sesiones **JWT en cookie `HttpOnly`** para gestionar una Copa de las Casas estilo Harry Potter entre amigos.

## Funcionalidades Principales
- **Ranking ponderado por media:** Cada casa compite por la media de puntos por miembro activo (`Total puntos / Nº de miembros en la casa`), mostrando también el total bruto, el Prefecto actual (`🎖️`) y el desglose individual.
- **RBAC estricto en Backend:**
  - **Director (`role: 'director'` — Daniel):** Único autorizado para sumar/restar puntos (`POST /api/logs`, `DELETE /api/logs/:id`), crear/editar/borrar retos y sanciones (`POST/PATCH/DELETE /api/rules`), mover usuarios entre casas y resetear tests del Quiz (`DELETE /api/quiz`).
  - **Prefecto (`isPrefect: true` — 1 por casa, automático):** Elegido automáticamente por la nota más alta del Quiz de su casa (desempate por menor tiempo). Puede reclutar usuarios sin casa, crear/invitar colegas a su casa y expulsar miembros de su propia casa (`PATCH /api/houses/members`).
  - **Estudiante (`role: 'student'`):** Consulta el ranking en vivo, el feed de salseo, el catálogo de retos, el histórico mensual y compite en el Quiz de Prefecto.
- **Quiz de Prefecto (`/quiz`):** 40 preguntas específicas (10 por cada casa) con corrección y cronómetro verificados en el servidor mediante token firmado.
- **Histórico Mensual y Copa Anual (`/history`):** Medallero anual de Copas Mensuales y desglose mes a mes.

## Configuración Local

1. Copia `.env.example` a `.env.local` y rellena tus variables:
   ```env
   MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/copa-de-las-casas?retryWrites=true&w=majority
   JWT_SECRET=una-clave-secreta-larga-y-aleatoria-de-al-menos-32-caracteres
   SEED_SECRET=opcional-clave-para-reseed
   ```

2. Instala dependencias y arranca en desarrollo:
   ```bash
   npm install
   npm run dev
   ```

3. **Inicializa los datos (Seed):**
   - Al abrir `/login` con la base de datos vacía aparecerá un botón de **"Inicializar Copa (Ejecutar Seed)"**, o bien haz un `POST /api/seed`.
   - Cuentas iniciales (contraseña por defecto: `123456`, editable desde el icono de llave en el header):
     - **Ravenclaw:** `Daniel` (`director`)
     - **Gryffindor:** `Xicle`, `Castillo`, `Secu`
     - **Hufflepuff:** `Lorena`, `Marta`, `Piro`
     - **Slytherin:** Vacía (activa y lista para fichajes)

## Despliegue en Vercel
1. Sube el proyecto a GitHub e impórtalo en **Vercel**.
2. Configura las variables de entorno `MONGODB_URI`, `JWT_SECRET` (y opcionalmente `SEED_SECRET`) en *Project Settings → Environment Variables*.
3. Despliega y ejecuta el seed inicial desde `/login` o `POST /api/seed`.
