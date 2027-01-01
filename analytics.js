/* ============================================
   MICONTROL - ESTADÍSTICAS DE VISITAS
============================================ */

(() => {

    "use strict";

    // Activación pendiente de revisión.
    const ESTADISTICAS_HABILITADAS = false;

    const DOMINIO_AUTORIZADO =
        "micontrol-app.github.io";

        const TOKEN_CLOUDFLARE =
    "2df94f18a9bb4d7ab4881fcc73518b7c";

    function puedeActivarEstadisticas() {

        try {

            return ESTADISTICAS_HABILITADAS &&
                location.protocol === "https:" &&
                location.hostname === DOMINIO_AUTORIZADO &&
                localStorage.getItem(
                    "consentimientoEstadisticas"
                ) === "aceptado";

        } catch (error) {

            return false;

        }

    }
function cargarEstadisticas() {

    if (!puedeActivarEstadisticas()) return;

    if (document.getElementById("cloudflare-analytics")) return;

    const script = document.createElement("script");

    script.id = "cloudflare-analytics";
    script.type = "module";
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";

    script.setAttribute(
        "data-cf-beacon",
        JSON.stringify({ token: TOKEN_CLOUDFLARE })
    );

        document.head.appendChild(script);

}

document.addEventListener(
    "consentimiento-estadisticas-actualizado",
    () => {

        if (!puedeActivarEstadisticas()) {

            if (document.getElementById("cloudflare-analytics")) {
                location.reload();
            }

            return;

        }

        cargarEstadisticas();

    }
);

window.addEventListener("storage", (evento) => {

    if (
        evento.key !== "consentimientoEstadisticas" &&
        evento.key !== null
    ) return;

    if (!puedeActivarEstadisticas()) {

        if (document.getElementById("cloudflare-analytics")) {
            location.reload();
            return;
        }

    } else {

        cargarEstadisticas();

    }

    if (typeof actualizarAjusteEstadisticas === "function") {
        actualizarAjusteEstadisticas();
    }

});

cargarEstadisticas();

})();