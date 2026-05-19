# The Reach Barbershop 💈

Este repositorio contiene el código del proyecto **The Reach Barbershop**, un sistema premium de reserva de citas y tienda online para barberías, con persistencia híbrida (SQL Server y LocalStorage de contingencia).

Para facilitar la entrega y organización del proyecto en GitHub, el código ha sido dividido de manera lógica en **4 partes**:

---

## 📁 Estructura del Repositorio por Partes

### 🔹 [Parte 1: Frontend - Base (HTML & CSS)](./Parte_1_Frontend_HTML_CSS)
Contiene la estructura visual básica y la hoja de estilos de la interfaz de usuario:
- `index.html`: Estructura principal del sitio web con fuentes personalizadas, Phosphor Icons y SDK de EmailJS.
- `styles.css`: Estilos premium adaptados para un diseño moderno (glassmorphism, animaciones, tema oscuro y acentos de color naranja y cian).

### 🔹 [Parte 2: Frontend - Lógica (JavaScript)](./Parte_2_Frontend_Logica)
Maneja el comportamiento y la lógica del cliente web:
- `app.js`: Motor de renderizado dinámico (Single Page Application), flujo de agenda de citas, gestión de carrito de compras, perfil de usuario y panel de barbero/admin.
- `data.js`: Capa de servicios que conecta con el backend e implementa la robusta contingencia offline local (LocalStorage) en caso de caída del servidor o desconexión de la BD.

### 🔹 [Parte 3: Backend - Servidor (Node.js & Express)](./Parte_3_Backend_Servidor)
El backend que expone la API RESTful conectada a SQL Server:
- `server.js`: Servidor Express que define los endpoints para servicios, barberos, productos, usuarios, citas y órdenes de compra.
- `package.json`: Configuración y dependencias del proyecto de Node.js (Express, CORS, MSSQL, Dotenv).
- `.env.example`: Plantilla de configuración para variables de entorno de la base de datos.

### 🔹 [Parte 4: Base de Datos (SQL Server)](./Parte_4_Base_De_Datos)
El diseño e inicialización de la base de datos relacional:
- `database.sql`: Script SQL completo de creación de tablas, llaves primarias, relaciones y carga de datos semilla para barberos, servicios, productos y citas de prueba.

---

## 🚀 Instrucciones de Configuración y Ejecución

Si deseas correr este proyecto de forma integrada localmente, coloca todos los archivos en un mismo directorio raíz y sigue estos pasos:

1. **Configuración de Base de Datos**:
   - Abre SQL Server Management Studio (SSMS) o tu cliente SQL preferido.
   - Ejecuta el script completo `database.sql` para crear la base de datos `ReachBarbershop` y sus tablas con datos de prueba.

2. **Configuración de Variables de Entorno**:
   - En el directorio del servidor backend, crea un archivo `.env` tomando como base el archivo `.env.example`.
   - Modifica el archivo `.env` con las credenciales de acceso reales de tu base de datos SQL local:
     ```env
     PORT=3000
     DB_USER=tu_usuario_sa
     DB_PASSWORD=tu_contraseña
     DB_SERVER=localhost
     DB_DATABASE=ReachBarbershop
     ```

3. **Instalación de Dependencias**:
   - Abre tu terminal en el directorio raíz del proyecto y ejecuta:
     ```bash
     npm install
     ```

4. **Iniciar el Servidor**:
   - Ejecuta el servidor API mediante:
     ```bash
     npm start
     ```
   - Verás en consola el mensaje `Servidor API corriendo en http://localhost:3000`.

5. **Abrir la Aplicación**:
   - Abre el archivo `index.html` en tu navegador web preferido para empezar a usar la aplicación.
