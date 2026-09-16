
Prompts utilizados para generar el simulador:

Prompt 1: Estructura base del simulador

Crea una estructura en C para un simulador de BBR (TCP Congestion Control) que incluya:

1. Struct BBRState con variables:
   - Fase actual (STARTUP, DRAIN, PROBE_BW, PROBE_RTT)
   - BW estimado, RTT actual, CWND
   - Inflight packets, RTT base
   - Contador de ciclos/RTTs

2. Struct NetworkParams con:
   - BW real de la red (Mbps)
   - RTT base (ms)
   - Packet delivery rate / Pérdida (%)
   - MSS (Maximum Segment Size)

3. Funciones core:
   - inicializar_bbr()
   - actualizar_estimaciones()
   - cambiar_fase()
   - calcular_cwnd()
   - simular_ciclo_rtt()

4. Funciones auxiliares:
   - calcular_bdp()
   - calcular_throughput()
   - aplicar_pacing_gain()

Implementa lógica sin SDL2 primero. Output: código limpio, bien estructurado.


Prompt 2: Lógica de simulación

Implementa la lógica de simulación de BBR:

1. Función simular_ciclo_rtt():
   - Enviar CWND paquetes
   - Simular pérdida según PDR
   - Calcular paquetes recibidos
   - Actualizar BW estimado (máximo BW reciente)
   - Actualizar RTT con jitter
   - Cambiar de fase si es necesario
   - Recalcular CWND según fase

2. Cambio de fase:
   - STARTUP → DRAIN: cuando detecta plateau de throughput
   - DRAIN → PROBE_BW: cuando inflight ≤ BDP
   - PROBE_BW ↔ PROBE_RTT: cada 10 segundos simulados
   - PROBE_RTT → PROBE_BW: después de 200ms

3. Pacing gain:
   - STARTUP: 2.77
   - DRAIN: 0.5
   - PROBE_BW: ciclo [1.25, 0.75, 1, 1, 1, 1.25, 1, 0.75]
   - PROBE_RTT: 1.0

Usa punteros para modificar estado en tiempo real.


Prompt 3: Integración SDL2 básica

Integra SDL2 para:

1. Ventana 1200x700, fondo negro (#1a1a1a)
2. Panel superior (480px alto):
   - 4 rectángulos con métricas:
     * BtBw (color: #00FF88)
     * RTprop (ms)
     * cwnd (paquetes)
     * Throughput (Mbps)
   - Fuente grande (número) y pequeña (label)

3. Gráfico área (400x250):
   - Eje X: tiempo (ciclos RTT)
   - Eje Y: Mbps (0-50)
   - Línea verde: Throughput real
   - Línea azul punteada: CWND (escalado a Mbps)
   - Grid de fondo
   - Leyenda

4. Área de controles sliders (300px alto):
   - Slider BW real (5-100 Mbps)
   - Slider RTT base (10-200 ms)
   - Slider PDR (0-10%)
   - Botones: Iniciar, Pausar, Reset

5. Área de estado:
   - Mostrar fase actual (STARTUP, DRAIN, PROBE_BW, PROBE_RTT)
   - Delaytext (ms acumulados)
   - Bottleneck utilization (%)


Prompt 4: Renderizado de gráficos

Implementa funciones de renderizado:

1. draw_metrics_panel():
   - Dibuja 4 rectángulos con borde y texto
   - Texto en verde (#00FF88) para valores
   - Alineado horizontalmente

2. draw_graph():
   - Área 900x300 para gráfico
   - Grid vertical (cada 50ms) y horizontal (cada 10 Mbps)
   - Dibuja línea verde (throughput real)
   - Dibuja línea azul punteada (CWND escalado)
   - Punto rojo en último dato
   - Eje X con etiquetas de tiempo
   - Eje Y con etiquetas de Mbps

3. draw_sliders():
   - 3 sliders horizontales
   - Cada uno con rango visible, valor actual, label
   - Fondo gris oscuro, botón azul

4. draw_buttons():
   - Botón "Iniciar" (azul)
   - Botón "Pausar" (naranja)
   - Botón "Reset" (rojo)
   - Detectar clicks

5. draw_status():
   - Mostrar estado actual
   - Delaytext, Bottleneck
   - Texto amarillo (#FFA500)

Prompt 5: Interactividad y loop principal

Implementa loop principal:

1. Manejo de eventos:
   - Click en sliders: actualizar valores
   - Drag en sliders: mover control
   - Click en botones: ejecutar acción
   - ESC: salir

2. Lógica de simulación:
   - Si simulación activa: simular_ciclo_rtt() cada frame
   - Guardar datos en historial para gráficos
   - Actualizar estado interno

3. Renderizado:
   - Limpiar pantalla (fondo negro)
   - Dibujar todos los paneles
   - SDL_RenderPresent()
   - FPS: 60fps

4. Control de tiempo:
   - Usar SDL_GetTicks() para timing
   - Simular 1 RTT cada 50ms de simulación (variable)
   - Escala de tiempo ajustable


Prompt 6: Optimización y limpieza

Refactoriza para:

1. Separación de responsabilidades:
   - bbr_core.c: lógica de simulación (sin SDL)
   - bbr_graphics.c: funciones de renderizado SDL2
   - bbr_ui.c: controles y eventos
   - main.c: loop principal y orquestación

2. Headers (.h):
   - bbr_core.h: estructuras y funciones públicas
   - bbr_graphics.h
   - bbr_ui.h

3. Optimizaciones:
   - Usar arrays circulares para historial de gráficos (últimos 100 datos)
   - Pre-renderizar fuentes al inicio
   - Minimal allocations en loop

4. Manejo de errores:
   - Validar init SDL2
   - Check NULL pointers
   - Liberar recursos en cleanup


Evolución del código

 Versión 1 (v1): Core del simulador
- ✅ Estructuras de datos
- ✅ Lógica de BBR pura
- ✅ Funciones de cálculo
- ❌ Sin gráficos
- ❌ Sin interactividad

 Versión Final: Simulador visual completo
- ✅ Integración SDL2
- ✅ Gráficos en tiempo real
- ✅ Sliders interactivos
- ✅ Botones de control
- ✅ Visualización de métricas
- ✅ Panel de estado
- ✅ Historial de datos
- ✅ Cambios dinámicos en parámetros
