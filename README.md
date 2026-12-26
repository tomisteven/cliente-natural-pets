# Natural Pet — Frontend

Tienda online y panel de administración para **Natural Pet S.R.L.**, distribuidora mayorista de alimentos y accesorios para mascotas.

## Tecnologías
- React 19 + Vite 7
- React Router 7
- Axios
- Context API (Auth, Cart, Currency, Theme)
- Framer Motion
- React Icons
- CSS Modules + sistema de diseño con variables CSS (tema claro / oscuro)

## Configuración
1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env` (opcional en desarrollo):
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
   Si no se define `VITE_API_URL`, en desarrollo usa `http://localhost:5000/api` y en producción el backend de Vercel.
3. Ejecutar:
   ```bash
   npm run dev      # desarrollo en http://localhost:3000
   npm run build    # build de producción en /dist
   ```

## Funcionalidades
- **Catálogo**: búsqueda por nombre/SKU, filtro por categoría, vista grilla/lista y paginación ("cargar más").
- **Detalle de producto** (`/producto/:slug`): se accede haciendo clic en la imagen o el nombre de cualquier tarjeta; muestra galería, SKU, descripción, stock, todas las listas de precios (menor, mayor desde N bolsas, lista, kilo y exclusivo), selector bolsa/kilo, compra directa, detalles completos y productos relacionados.
- **Formas de venta**: bolsa cerrada por menor, precio por mayor automático desde la cantidad configurada, y venta suelta por kilo.
- **Carrito**: persistente, cantidades, cupones de descuento y mínimo de compra para kilos sueltos.
- **Checkout**: datos de contacto (incluye teléfono), forma de pago con recargo, registro del pedido en el backend y envío por WhatsApp.
- **Cuenta**: login/registro, puntos acumulados, historial de pedidos y Zona VIP con productos exclusivos.
- **Admin** (`/admin`): panel con sidebar para Productos (búsqueda, paginación, cambio de categoría masivo y **orden manual con arrastrar/soltar, flechas y "fijar primero"**), Categorías (crear, eliminar y ordenar), Combos, Pedidos (estados + ticket imprimible), Usuarios, Cupones, Suscriptores y Configuración.
- **Configuración de grilla**: en Admin → Configuración se elige cuántos productos por fila mostrar en computadora (3, 4, 5 o 6) y en celular (1 o 2). Las tarjetas se adaptan automáticamente al ancho (por defecto 5 en escritorio y 2 en móvil).

## Estructura
```text
src/
├── api/            # Clientes axios por recurso
├── components/     # Header, Footer, ProductCard, CartDrawer, Auth, etc.
├── context/        # Auth, Cart, Currency, Theme
├── pages/          # Home, Products, Combos, Checkout, Profile, Admin
└── utils/          # pricing.js (motor de precios), formatos, contacto
```

## Reglas de precios (`src/utils/pricing.js`)
- **Bolsa cerrada (por menor)**: `precioMenor` (o `precio` base como respaldo).
- **Por mayor**: desde `wholesaleMinQuantity` bolsas (Configuración, por defecto 10) se usa `precioMayor`.
- **Suelto por kilo**: `precioXKilo` o, si está vacío, `precioLista / kilos`.
- Los totales se recalculan también en el servidor al crear el pedido.
