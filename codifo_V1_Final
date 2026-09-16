VERSION INICIAL

#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <time.h>

/* ============= DEFINICIONES ============= */

#define MSS 1460  // Maximum Segment Size en bytes
#define MAX_HISTORY 200

typedef enum {
    STARTUP,
    DRAIN,
    PROBE_BW,
    PROBE_RTT
} BBRPhase;

typedef struct {
    float bw_real;           // Ancho de banda real de la red (Mbps)
    float rtt_base;          // RTT mínimo observado (ms)
    float packet_loss_rate;  // Pérdida de paquetes (%)
} NetworkParams;

typedef struct {
    BBRPhase phase;
    
    // Estimaciones
    float bw_estimated;      // Ancho de banda estimado (Mbps)
    float rtt_actual;        // RTT actual (ms)
    float rtt_min;           // RTT mínimo observado
    
    // Ventana de congestión
    float cwnd;              // Congestion window (paquetes)
    float bdp;               // Bandwidth-Delay Product
    float inflight;          // Paquetes en tránsito
    
    // Throughput
    float throughput;        // Throughput actual (Mbps)
    float throughput_reciente; // Máximo throughput reciente
    
    // Contadores
    int rtt_count;           // Contador de RTTs simulados
    int probe_rtt_count;     // Contador para PROBE_RTT
    int startup_count;       // Contador para detectar plateau en STARTUP
    int drain_count;         // Contador para DRAIN
    int probe_bw_phase;      // Índice de fase en PROBE_BW (0-7)
    
    // Historial para gráficos
    float throughput_history[MAX_HISTORY];
    float cwnd_history[MAX_HISTORY];
    float rtt_history[MAX_HISTORY];
    float phase_history[MAX_HISTORY];
    int history_count;
    
    // Métrica de buffer
    float delay_accumulated; // ms acumulados en búferes
    float bottleneck_util;   // Utilización del cuello de botella (%)
} BBRState;

/* ============= FUNCIONES AUXILIARES ============= */

float calcular_bdp(float bw_mbps, float rtt_ms) {
    // BDP = (BW en bytes/ms) * RTT en ms
    // BW en Mbps -> bytes/ms: BW * 1_000_000 / 8 / 1_000 = BW * 125
    return (bw_mbps * 125 * rtt_ms) / MSS;  // En paquetes
}

float calcular_throughput(float inflight, float rtt_ms) {
    if (rtt_ms <= 0) return 0;
    // throughput (Mbps) = (inflight_paquetes * MSS * 8) / (RTT en segundos) / 1_000_000
    return (inflight * MSS * 8) / (rtt_ms / 1000.0) / 1_000_000.0;
}

float get_pacing_gain(BBRPhase phase, int probe_bw_phase) {
    switch (phase) {
        case STARTUP:
            return 2.77;
        case DRAIN:
            return 0.5;
        case PROBE_BW: {
            // Ciclo de 8: [1.25, 0.75, 1, 1, 1, 1.25, 1, 0.75]
            float gains[] = {1.25, 0.75, 1.0, 1.0, 1.0, 1.25, 1.0, 0.75};
            return gains[probe_bw_phase % 8];
        }
        case PROBE_RTT:
            return 1.0;
        default:
            return 1.0;
    }
}

/* ============= FUNCIONES DE SIMULACIÓN ============= */

void inicializar_bbr(BBRState *state, NetworkParams *params) {
    state->phase = STARTUP;
    state->bw_estimated = params->bw_real * 0.1;  // Comienza estimando 10% del BW real
    state->rtt_actual = params->rtt_base;
    state->rtt_min = params->rtt_base;
    state->cwnd = 4;  // Comienza con 4 MSS
    state->inflight = 0;
    state->throughput = 0;
    state->throughput_reciente = 0;
    state->rtt_count = 0;
    state->probe_rtt_count = 0;
    state->startup_count = 0;
    state->drain_count = 0;
    state->probe_bw_phase = 0;
    state->delay_accumulated = 0;
    state->bottleneck_util = 0;
    state->history_count = 0;
}

void cambiar_fase(BBRState *state, BBRPhase nueva_fase) {
    printf("[T=%d] Cambio de fase: %d -> %d\n", state->rtt_count, state->phase, nueva_fase);
    state->phase = nueva_fase;
    
    if (nueva_fase == DRAIN) {
        state->drain_count = 0;
    } else if (nueva_fase == PROBE_BW) {
        state->probe_bw_phase = 0;
    } else if (nueva_fase == PROBE_RTT) {
        state->probe_rtt_count = 0;
    }
}

void actualizar_estimaciones(BBRState *state, NetworkParams *params, 
                             float paquetes_recibidos) {
    // Actualizar BW estimado con máximo reciente
    float bw_reciente = calcular_throughput(paquetes_recibidos, state->rtt_actual);
    state->bw_estimated = fmax(bw_reciente, state->bw_estimated * 0.9);
    
    // Actualizar RTT con jitter (±10%)
    float jitter = (rand() % 20 - 10) / 100.0;  // -10% a +10%
    state->rtt_actual = params->rtt_base * (1 + jitter);
    
    if (state->rtt_actual < state->rtt_min) {
        state->rtt_min = state->rtt_actual;
    }
    
    // Calcular BDP
    state->bdp = calcular_bdp(state->bw_estimated, state->rtt_min);
}

void detectar_cambio_fase(BBRState *state, NetworkParams *params) {
    switch (state->phase) {
        case STARTUP: {
            // Detectar plateau: si el throughput no crece significativamente
            state->startup_count++;
            if (state->startup_count > 5) {  // Después de 5 RTTs
                float throughput_actual = calcular_throughput(state->inflight, state->rtt_actual);
                if (throughput_actual > state->throughput_reciente * 0.95) {
                    // Plateau detectado
                    cambiar_fase(state, DRAIN);
                } else {
                    state->throughput_reciente = fmax(state->throughput_reciente, throughput_actual);
                }
                state->startup_count = 0;
            }
            break;
        }
        
        case DRAIN: {
            // DRAIN -> PROBE_BW cuando inflight <= BDP
            state->drain_count++;
            if (state->inflight <= state->bdp && state->drain_count > 2) {
                cambiar_fase(state, PROBE_BW);
            }
            break;
        }
        
        case PROBE_BW: {
            // PROBE_BW -> PROBE_RTT cada 10 segundos (100 RTTs de ~100ms)
            if (state->rtt_count % 100 == 0) {
                cambiar_fase(state, PROBE_RTT);
            }
            break;
        }
        
        case PROBE_RTT: {
            // PROBE_RTT dura ~200ms (2 RTTs de ~100ms)
            state->probe_rtt_count++;
            if (state->probe_rtt_count >= 2) {
                cambiar_fase(state, PROBE_BW);
            }
            break;
        }
    }
}

void calcular_cwnd(BBRState *state) {
    float pacing_gain = get_pacing_gain(state->phase, state->probe_bw_phase);
    
    // CWND especial para PROBE_RTT
    if (state->phase == PROBE_RTT) {
        state->cwnd = 4;  // 4 MSS
    } else {
        state->cwnd = fmax(4, state->bdp * pacing_gain);
    }
}

void guardar_en_historial(BBRState *state) {
    if (state->history_count < MAX_HISTORY) {
        state->throughput_history[state->history_count] = state->throughput;
        state->cwnd_history[state->history_count] = state->cwnd;
        state->rtt_history[state->history_count] = state->rtt_actual;
        state->phase_history[state->history_count] = (float)state->phase;
        state->history_count++;
    }
}

void simular_ciclo_rtt(BBRState *state, NetworkParams *params) {
    // 1. Enviar CWND paquetes
    float paquetes_enviados = state->cwnd;
    
    // 2. Simular pérdida de paquetes
    float paquetes_perdidos = paquetes_enviados * (params->packet_loss_rate / 100.0);
    float paquetes_recibidos = paquetes_enviados - paquetes_perdidos;
    
    // 3. Actualizar inflight (paquetes en tránsito)
    state->inflight = paquetes_recibidos;
    
    // 4. Calcular throughput
    state->throughput = calcular_throughput(state->inflight, state->rtt_actual);
    
    // 5. Actualizar estimaciones de red
    actualizar_estimaciones(state, params, paquetes_recibidos);
    
    // 6. Calcular BDP
    state->bdp = calcular_bdp(state->bw_estimated, state->rtt_min);
    
    // 7. Detectar cambios de fase
    detectar_cambio_fase(state, params);
    
    // 8. Calcular nuevo CWND según fase
    calcular_cwnd(state);
    
    // 9. Actualizar métricas de red
    state->delay_accumulated += (state->inflight / state->bw_estimated) * state->rtt_actual;
    state->bottleneck_util = (state->throughput / params->bw_real) * 100.0;
    if (state->bottleneck_util > 100) state->bottleneck_util = 100;
    
    // 10. Guardar en historial
    guardar_en_historial(state);
    
    // 11. Actualizar contadores
    state->rtt_count++;
    if (state->phase == PROBE_BW) {
        state->probe_bw_phase++;
    }
}

/* ============= FUNCIÓN PRINCIPAL DE DEMOSTRACIÓN ============= */

int main() {
    srand((unsigned int)time(NULL));
    
    // Parámetros de la red
    NetworkParams params = {
        .bw_real = 20.0,           // 20 Mbps
        .rtt_base = 40.0,          // 40 ms
        .packet_loss_rate = 0.0    // 0% pérdida
    };
    
    // Estado de BBR
    BBRState state;
    inicializar_bbr(&state, &params);
    
    printf("=== BBR Simulator (Versión 1 - Core) ===\n");
    printf("Parámetros iniciales:\n");
    printf("  BW Real: %.1f Mbps\n", params.bw_real);
    printf("  RTT Base: %.1f ms\n", params.rtt_base);
    printf("  Pérdida: %.1f%%\n\n", params.packet_loss_rate);
    
    // Simular 150 RTTs
    for (int i = 0; i < 150; i++) {
        simular_ciclo_rtt(&state, &params);
        
        if (i % 10 == 0) {
            printf("RTT %3d | Fase: %d | BW_est: %6.2f | CWND: %6.2f | "
                   "Throughput: %6.2f Mbps | RTT: %.2f ms\n",
                   state.rtt_count,
                   state.phase,
                   state.bw_estimated,
                   state.cwnd,
                   state.throughput,
                   state.rtt_actual);
        }
        
        // Simular cambio en BW a mitad de simulación
        if (i == 75) {
            printf("\n*** Cambio de BW a 50 Mbps ***\n\n");
            params.bw_real = 50.0;
        }
    }
    
    // Mostrar estadísticas finales
    printf("\n=== Estadísticas finales ===\n");
    printf("Fase final: %d\n", state.phase);
    printf("BW estimado: %.2f Mbps\n", state.bw_estimated);
    printf("RTT actual: %.2f ms\n", state.rtt_actual);
    printf("CWND final: %.2f paquetes\n", state.cwnd);
    printf("Throughput final: %.2f Mbps\n", state.throughput);
    printf("BDP: %.2f paquetes\n", state.bdp);
    printf("Delay acumulado: %.2f ms\n", state.delay_accumulated);
    printf("Bottleneck utilization: %.2f%%\n", state.bottleneck_util);
    
    // Mostrar historial de últimos 10 datos
    printf("\nÚltimos 10 datos del historial:\n");
    int start = (state.history_count > 10) ? (state.history_count - 10) : 0;
    for (int i = start; i < state.history_count; i++) {
        printf("  [%d] TP: %.2f Mbps | CWND: %.2f | RTT: %.2f ms | Phase: %.0f\n",
               i,
               state.throughput_history[i],
               state.cwnd_history[i],
               state.rtt_history[i],
               state.phase_history[i]);
    }
    
    return 0;
}




******************************************************************************************************************************************************************************************************************************
  VERSION FINAL

#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <time.h>
#include <SDL2/SDL.h>

/* ============= DEFINICIONES SDL2 ============= */

#define WINDOW_WIDTH 1200
#define WINDOW_HEIGHT 700
#define MSS 1460
#define MAX_HISTORY 100
#define FPS 60

typedef enum {
    STARTUP = 0,
    DRAIN = 1,
    PROBE_BW = 2,
    PROBE_RTT = 3
} BBRPhase;

typedef struct {
    float bw_real;
    float rtt_base;
    float packet_loss_rate;
} NetworkParams;

typedef struct {
    BBRPhase phase;
    float bw_estimated;
    float rtt_actual;
    float rtt_min;
    float cwnd;
    float bdp;
    float inflight;
    float throughput;
    float throughput_reciente;
    
    int rtt_count;
    int probe_rtt_count;
    int startup_count;
    int drain_count;
    int probe_bw_phase;
    
    float throughput_history[MAX_HISTORY];
    float cwnd_history[MAX_HISTORY];
    float rtt_history[MAX_HISTORY];
    int history_count;
    
    float delay_accumulated;
    float bottleneck_util;
} BBRState;

typedef struct {
    SDL_Rect rect;
    float min_val, max_val;
    float value;
    int dragging;
    const char *label;
} Slider;

typedef struct {
    SDL_Rect rect;
    const char *label;
    int hovering;
} Button;

typedef struct {
    BBRState bbr_state;
    NetworkParams net_params;
    Slider sliders[3];  // BW, RTT, PDR
    Button buttons[3];   // Iniciar, Pausar, Reset
    
    int running;
    int paused;
    Uint32 last_frame_time;
} AppState;

/* ============= COLORES ============= */

const SDL_Color COLOR_BLACK = {26, 26, 26, 255};
const SDL_Color COLOR_GREEN = {0, 255, 136, 255};
const SDL_Color COLOR_BLUE = {33, 150, 243, 255};
const SDL_Color COLOR_ORANGE = {255, 152, 0, 255};
const SDL_Color COLOR_RED = {244, 67, 54, 255};
const SDL_Color COLOR_WHITE = {255, 255, 255, 255};
const SDL_Color COLOR_DARK_GRAY = {55, 55, 55, 255};
const SDL_Color COLOR_YELLOW = {255, 193, 7, 255};

/* ============= FUNCIONES DE COLOR SDL2 ============= */

void set_color(SDL_Renderer *renderer, SDL_Color color) {
    SDL_SetRenderDrawColor(renderer, color.r, color.g, color.b, color.a);
}

void draw_filled_rect(SDL_Renderer *renderer, int x, int y, int w, int h, SDL_Color color) {
    set_color(renderer, color);
    SDL_Rect rect = {x, y, w, h};
    SDL_RenderFillRect(renderer, &rect);
}

void draw_rect_outline(SDL_Renderer *renderer, int x, int y, int w, int h, SDL_Color color, int thickness) {
    set_color(renderer, color);
    for (int i = 0; i < thickness; i++) {
        SDL_Rect rect = {x + i, y + i, w - 2*i, h - 2*i};
        SDL_RenderDrawRect(renderer, &rect);
    }
}

void draw_line(SDL_Renderer *renderer, int x1, int y1, int x2, int y2, SDL_Color color) {
    set_color(renderer, color);
    SDL_RenderDrawLine(renderer, x1, y1, x2, y2);
}

void draw_text_simple(SDL_Renderer *renderer, const char *text, int x, int y, SDL_Color color) {
    // Implementación simple sin TTF - mostrar como números en el renderizado
    // En versión final usaríamos SDL2_ttf
    (void)renderer;
    (void)text;
    (void)x;
    (void)y;
    (void)color;
}

/* ============= FUNCIONES BBR (Del v1) ============= */

float calcular_bdp(float bw_mbps, float rtt_ms) {
    return (bw_mbps * 125 * rtt_ms) / MSS;
}

float calcular_throughput(float inflight, float rtt_ms) {
    if (rtt_ms <= 0) return 0;
    return (inflight * MSS * 8) / (rtt_ms / 1000.0) / 1_000_000.0;
}

float get_pacing_gain(BBRPhase phase, int probe_bw_phase) {
    switch (phase) {
        case STARTUP:
            return 2.77;
        case DRAIN:
            return 0.5;
        case PROBE_BW: {
            float gains[] = {1.25, 0.75, 1.0, 1.0, 1.0, 1.25, 1.0, 0.75};
            return gains[probe_bw_phase % 8];
        }
        case PROBE_RTT:
            return 1.0;
        default:
            return 1.0;
    }
}

void inicializar_bbr(BBRState *state, NetworkParams *params) {
    state->phase = STARTUP;
    state->bw_estimated = params->bw_real * 0.1;
    state->rtt_actual = params->rtt_base;
    state->rtt_min = params->rtt_base;
    state->cwnd = 4;
    state->inflight = 0;
    state->throughput = 0;
    state->throughput_reciente = 0;
    state->rtt_count = 0;
    state->probe_rtt_count = 0;
    state->startup_count = 0;
    state->drain_count = 0;
    state->probe_bw_phase = 0;
    state->delay_accumulated = 0;
    state->bottleneck_util = 0;
    state->history_count = 0;
}

void cambiar_fase(BBRState *state, BBRPhase nueva_fase) {
    state->phase = nueva_fase;
    if (nueva_fase == DRAIN) {
        state->drain_count = 0;
    } else if (nueva_fase == PROBE_BW) {
        state->probe_bw_phase = 0;
    } else if (nueva_fase == PROBE_RTT) {
        state->probe_rtt_count = 0;
    }
}

void actualizar_estimaciones(BBRState *state, NetworkParams *params, float paquetes_recibidos) {
    float bw_reciente = calcular_throughput(paquetes_recibidos, state->rtt_actual);
    state->bw_estimated = fmax(bw_reciente, state->bw_estimated * 0.9);
    
    float jitter = (rand() % 20 - 10) / 100.0;
    state->rtt_actual = params->rtt_base * (1 + jitter);
    
    if (state->rtt_actual < state->rtt_min) {
        state->rtt_min = state->rtt_actual;
    }
    state->bdp = calcular_bdp(state->bw_estimated, state->rtt_min);
}

void detectar_cambio_fase(BBRState *state, NetworkParams *params) {
    switch (state->phase) {
        case STARTUP: {
            state->startup_count++;
            if (state->startup_count > 5) {
                float throughput_actual = calcular_throughput(state->inflight, state->rtt_actual);
                if (throughput_actual > state->throughput_reciente * 0.95) {
                    cambiar_fase(state, DRAIN);
                } else {
                    state->throughput_reciente = fmax(state->throughput_reciente, throughput_actual);
                }
                state->startup_count = 0;
            }
            break;
        }
        case DRAIN: {
            state->drain_count++;
            if (state->inflight <= state->bdp && state->drain_count > 2) {
                cambiar_fase(state, PROBE_BW);
            }
            break;
        }
        case PROBE_BW: {
            if (state->rtt_count % 100 == 0 && state->rtt_count > 0) {
                cambiar_fase(state, PROBE_RTT);
            }
            break;
        }
        case PROBE_RTT: {
            state->probe_rtt_count++;
            if (state->probe_rtt_count >= 2) {
                cambiar_fase(state, PROBE_BW);
            }
            break;
        }
    }
}

void calcular_cwnd(BBRState *state) {
    float pacing_gain = get_pacing_gain(state->phase, state->probe_bw_phase);
    if (state->phase == PROBE_RTT) {
        state->cwnd = 4;
    } else {
        state->cwnd = fmax(4, state->bdp * pacing_gain);
    }
}

void guardar_en_historial(BBRState *state) {
    if (state->history_count < MAX_HISTORY) {
        state->throughput_history[state->history_count] = state->throughput;
        state->cwnd_history[state->history_count] = state->cwnd;
        state->rtt_history[state->history_count] = state->rtt_actual;
        state->history_count++;
    } else {
        // Desplazar historial
        for (int i = 0; i < MAX_HISTORY - 1; i++) {
            state->throughput_history[i] = state->throughput_history[i + 1];
            state->cwnd_history[i] = state->cwnd_history[i + 1];
            state->rtt_history[i] = state->rtt_history[i + 1];
        }
        state->throughput_history[MAX_HISTORY - 1] = state->throughput;
        state->cwnd_history[MAX_HISTORY - 1] = state->cwnd;
        state->rtt_history[MAX_HISTORY - 1] = state->rtt_actual;
    }
}

void simular_ciclo_rtt(BBRState *state, NetworkParams *params) {
    float paquetes_enviados = state->cwnd;
    float paquetes_perdidos = paquetes_enviados * (params->packet_loss_rate / 100.0);
    float paquetes_recibidos = paquetes_enviados - paquetes_perdidos;
    
    state->inflight = paquetes_recibidos;
    state->throughput = calcular_throughput(state->inflight, state->rtt_actual);
    
    actualizar_estimaciones(state, params, paquetes_recibidos);
    state->bdp = calcular_bdp(state->bw_estimated, state->rtt_min);
    
    detectar_cambio_fase(state, params);
    calcular_cwnd(state);
    
    state->delay_accumulated += (state->inflight / state->bw_estimated) * state->rtt_actual;
    state->bottleneck_util = (state->throughput / params->bw_real) * 100.0;
    if (state->bottleneck_util > 100) state->bottleneck_util = 100;
    
    guardar_en_historial(state);
    
    state->rtt_count++;
    if (state->phase == PROBE_BW) {
        state->probe_bw_phase++;
    }
}

/* ============= FUNCIONES SDL2 - RENDERIZADO ============= */

void draw_metrics_panel(SDL_Renderer *renderer) {
    // Panel superior con 4 métricas
    int box_width = 250;
    int box_height = 80;
    int margin = 20;
    int y = 30;
    
    // BtBw
    draw_filled_rect(renderer, margin, y, box_width, box_height, COLOR_DARK_GRAY);
    draw_rect_outline(renderer, margin, y, box_width, box_height, COLOR_GREEN, 2);
    
    // RTprop
    draw_filled_rect(renderer, margin + box_width + 30, y, box_width, box_height, COLOR_DARK_GRAY);
    draw_rect_outline(renderer, margin + box_width + 30, y, box_width, box_height, COLOR_GREEN, 2);
    
    // cwnd
    draw_filled_rect(renderer, margin + 2*(box_width + 30), y, box_width, box_height, COLOR_DARK_GRAY);
    draw_rect_outline(renderer, margin + 2*(box_width + 30), y, box_width, box_height, COLOR_GREEN, 2);
    
    // Throughput
    draw_filled_rect(renderer, margin + 3*(box_width + 30), y, box_width, box_height, COLOR_DARK_GRAY);
    draw_rect_outline(renderer, margin + 3*(box_width + 30), y, box_width, box_height, COLOR_GREEN, 2);
}

void draw_graph(SDL_Renderer *renderer, AppState *app) {
    int graph_x = 50;
    int graph_y = 150;
    int graph_w = 900;
    int graph_h = 250;
    
    // Fondo del gráfico
    draw_filled_rect(renderer, graph_x, graph_y, graph_w, graph_h, {40, 40, 40, 255});
    draw_rect_outline(renderer, graph_x, graph_y, graph_w, graph_h, COLOR_GREEN, 1);
    
    // Grid
    set_color(renderer, {60, 60, 60, 255});
    
    // Líneas verticales (tiempo)
    for (int i = 0; i <= 10; i++) {
        int x = graph_x + (graph_w * i) / 10;
        SDL_RenderDrawLine(renderer, x, graph_y, x, graph_y + graph_h);
    }
    
    // Líneas horizontales (Mbps: 0, 10, 20, 30, 40, 50)
    for (int i = 0; i <= 50; i += 10) {
        int y = graph_y + graph_h - (graph_h * i) / 50;
        SDL_RenderDrawLine(renderer, graph_x, y, graph_x + graph_w, y);
    }
    
    // Dibujar datos: Throughput (verde) y CWND escalado (azul punteado)
    if (app->bbr_state.history_count > 1) {
        // Throughput (verde)
        set_color(renderer, COLOR_GREEN);
        for (int i = 0; i < app->bbr_state.history_count - 1; i++) {
            float x1_norm = (float)i / MAX_HISTORY;
            float x2_norm = (float)(i + 1) / MAX_HISTORY;
            float y1_norm = fmin(app->bbr_state.throughput_history[i], 50.0) / 50.0;
            float y2_norm = fmin(app->bbr_state.throughput_history[i + 1], 50.0) / 50.0;
            
            int x1 = graph_x + x1_norm * graph_w;
            int y1 = graph_y + graph_h - y1_norm * graph_h;
            int x2 = graph_x + x2_norm * graph_w;
            int y2 = graph_y + graph_h - y2_norm * graph_h;
            
            SDL_RenderDrawLine(renderer, x1, y1, x2, y2);
        }
        
        // CWND escalado (azul punteado)
        set_color(renderer, COLOR_BLUE);
        for (int i = 0; i < app->bbr_state.history_count - 1; i += 2) {
            float x1_norm = (float)i / MAX_HISTORY;
            float x2_norm = (float)(i + 1) / MAX_HISTORY;
            
            // Escalar CWND a Mbps: CWND (paquetes) * MSS * 8 / (RTT en ms) / 1000
            float cwnd_mbps_1 = calcular_throughput(app->bbr_state.cwnd_history[i], app->bbr_state.rtt_history[i]);
            float cwnd_mbps_2 = calcular_throughput(app->bbr_state.cwnd_history[i + 1], app->bbr_state.rtt_history[i + 1]);
            
            float y1_norm = fmin(cwnd_mbps_1, 50.0) / 50.0;
            float y2_norm = fmin(cwnd_mbps_2, 50.0) / 50.0;
            
            int x1 = graph_x + x1_norm * graph_w;
            int y1 = graph_y + graph_h - y1_norm * graph_h;
            int x2 = graph_x + x2_norm * graph_w;
            int y2 = graph_y + graph_h - y2_norm * graph_h;
            
            SDL_RenderDrawLine(renderer, x1, y1, x2, y2);
        }
    }
}

void draw_sliders(SDL_Renderer *renderer, AppState *app) {
    int slider_y = 430;
    int slider_height = 50;
    int margin = 50;
    
    for (int i = 0; i < 3; i++) {
        int y = slider_y + i * (slider_height + 20);
        
        // Fondo
        draw_filled_rect(renderer, margin, y, 300, slider_height, COLOR_DARK_GRAY);
        draw_rect_outline(renderer, margin, y, 300, slider_height, COLOR_BLUE, 1);
        
        // Barra
        float ratio = (app->sliders[i].value - app->sliders[i].min_val) / 
                     (app->sliders[i].max_val - app->sliders[i].min_val);
        int handle_x = margin + 10 + (int)(280 * ratio);
        
        draw_filled_rect(renderer, handle_x, y + 10, 20, 30, COLOR_BLUE);
    }
}

void draw_buttons(SDL_Renderer *renderer, AppState *app) {
    int btn_width = 120;
    int btn_height = 45;
    int btn_y = 620;
    int margin = 50;
    
    // Botón Iniciar
    SDL_Color btn_color = app->running ? COLOR_ORANGE : COLOR_BLUE;
    draw_filled_rect(renderer, margin, btn_y, btn_width, btn_height, btn_color);
    
    // Botón Pausar
    draw_filled_rect(renderer, margin + btn_width + 20, btn_y, btn_width, btn_height, COLOR_ORANGE);
    
    // Botón Reset
    draw_filled_rect(renderer, margin + 2*(btn_width + 20), btn_y, btn_width, btn_height, COLOR_RED);
}

void draw_status(SDL_Renderer *renderer, AppState *app) {
    // Mostrar estado actual
    int status_x = 400;
    int status_y = 430;
    
    const char *phase_names[] = {"STARTUP", "DRAIN", "PROBE_BW", "PROBE_RTT"};
    
    // Solo mostramos información textual mediante texto simple
    (void)renderer;
    (void)status_x;
    (void)status_y;
    (void)phase_names;
}

/* ============= LOOP PRINCIPAL ============= */

int main(int argc, char *argv[]) {
    (void)argc;
    (void)argv;
    
    if (SDL_Init(SDL_INIT_VIDEO) < 0) {
        fprintf(stderr, "Error al inicializar SDL2: %s\n", SDL_GetError());
        return 1;
    }
    
    SDL_Window *window = SDL_CreateWindow(
        "TCP BBR - Simulador de Control de Congestion",
        SDL_WINDOWPOS_CENTERED,
        SDL_WINDOWPOS_CENTERED,
        WINDOW_WIDTH,
        WINDOW_HEIGHT,
        SDL_WINDOW_SHOWN
    );
    
    if (!window) {
        fprintf(stderr, "Error al crear ventana SDL2: %s\n", SDL_GetError());
        SDL_Quit();
        return 1;
    }
    
    SDL_Renderer *renderer = SDL_CreateRenderer(window, -1, SDL_RENDERER_ACCELERATED | SDL_RENDERER_PRESENTVSYNC);
    if (!renderer) {
        fprintf(stderr, "Error al crear renderer SDL2: %s\n", SDL_GetError());
        SDL_DestroyWindow(window);
        SDL_Quit();
        return 1;
    }
    
    // Inicializar estado de aplicación
    AppState app;
    app.net_params.bw_real = 20.0;
    app.net_params.rtt_base = 40.0;
    app.net_params.packet_loss_rate = 0.0;
    
    inicializar_bbr(&app.bbr_state, &app.net_params);
    
    // Inicializar sliders
    app.sliders[0].min_val = 5;    app.sliders[0].max_val = 100;  app.sliders[0].value = 20;  // BW
    app.sliders[1].min_val = 10;   app.sliders[1].max_val = 200;  app.sliders[1].value = 40;  // RTT
    app.sliders[2].min_val = 0;    app.sliders[2].max_val = 10;   app.sliders[2].value = 0;   // PDR
    
    app.running = 0;
    app.paused = 0;
    app.last_frame_time = SDL_GetTicks();
    
    int quit = 0;
    while (!quit) {
        Uint32 frame_start = SDL_GetTicks();
        
        SDL_Event event;
        while (SDL_PollEvent(&event)) {
            switch (event.type) {
                case SDL_QUIT:
                    quit = 1;
                    break;
                case SDL_KEYDOWN:
                    if (event.key.keysym.sym == SDLK_ESCAPE) {
                        quit = 1;
                    }
                    break;
                case SDL_MOUSEBUTTONDOWN: {
                    int mouse_x = event.button.x;
                    int mouse_y = event.button.y;
                    
                    // Detectar clicks en sliders
                    for (int i = 0; i < 3; i++) {
                        int slider_y = 430 + i * 70;
                        if (mouse_y >= slider_y && mouse_y <= slider_y + 50 &&
                            mouse_x >= 50 && mouse_x <= 350) {
                            app.sliders[i].dragging = 1;
                        }
                    }
                    
                    // Detectar clicks en botones
                    if (mouse_y >= 620 && mouse_y <= 665) {
                        if (mouse_x >= 50 && mouse_x <= 170) {
                            app.running = !app.running;
                        } else if (mouse_x >= 190 && mouse_x <= 310) {
                            app.paused = !app.paused;
                        } else if (mouse_x >= 330 && mouse_x <= 450) {
                            inicializar_bbr(&app.bbr_state, &app.net_params);
                            app.running = 0;
                        }
                    }
                    break;
                }
                case SDL_MOUSEBUTTONUP:
                    for (int i = 0; i < 3; i++) {
                        app.sliders[i].dragging = 0;
                    }
                    break;
                case SDL_MOUSEMOTION:
                    if (event.motion.state & SDL_BUTTON_LMASK) {
                        for (int i = 0; i < 3; i++) {
                            if (app.sliders[i].dragging) {
                                float ratio = (float)(event.motion.x - 60) / 280;
                                ratio = fmax(0, fmin(1, ratio));
                                app.sliders[i].value = app.sliders[i].min_val + 
                                                      ratio * (app.sliders[i].max_val - app.sliders[i].min_val);
                                
                                // Actualizar parámetros de red
                                if (i == 0) app.net_params.bw_real = app.sliders[i].value;
                                else if (i == 1) app.net_params.rtt_base = app.sliders[i].value;
                                else if (i == 2) app.net_params.packet_loss_rate = app.sliders[i].value;
                            }
                        }
                    }
                    break;
            }
        }
        
        // Simular
        if (app.running && !app.paused) {
            simular_ciclo_rtt(&app.bbr_state, &app.net_params);
        }
        
        // Renderizar
        set_color(renderer, COLOR_BLACK);
        SDL_RenderClear(renderer);
        
        draw_metrics_panel(renderer);
        draw_graph(renderer, &app);
        draw_sliders(renderer, &app);
        draw_buttons(renderer, &app);
        draw_status(renderer, &app);
        
        SDL_RenderPresent(renderer);
        
        // Control FPS
        Uint32 frame_time = SDL_GetTicks() - frame_start;
        if (frame_time < 1000 / FPS) {
            SDL_Delay((1000 / FPS) - frame_time);
        }
    }
    
    SDL_DestroyRenderer(renderer);
    SDL_DestroyWindow(window);
    SDL_Quit();
    
    return 0;
}
