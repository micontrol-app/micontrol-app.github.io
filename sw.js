
/* MICONTROL 2.0 - SERVICE WORKER */

const CACHE_NAME = "micontrol-v19";

const ARCHIVOS = [
    "./index.html",
    "./style.css",
    "./script.js",
    "./analytics.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png",
    "./privacidad.html",
    "./aviso-legal.html",
    "./terminos.html",
    "./licencias.html",
    "./LICENCIAS-TERCEROS.txt",
    "./libs/chart.umd.min.js",
    "./libs/xlsx.full.min.js",
    "./libs/lucide.min.js",
    "./libs/jspdf.umd.min.js"
];

/* INSTALAR SERVICE WORKER */

self.addEventListener("install", evento => {
    evento.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            const solicitudes = ARCHIVOS.map(archivo =>
                new Request(archivo, { cache: "reload" })
            );

            return cache.addAll(solicitudes);
        })
    );
});

/* ELIMINAR CACHÉS ANTIGUAS DE MICONTROL */

self.addEventListener("activate", evento => {
    evento.waitUntil(
        caches.keys().then(claves => {
            return Promise.all(
                claves
                    .filter(clave =>
                        /^micontrol-v\d+$/.test(clave) &&
                        clave !== CACHE_NAME
                    )
                    .map(clave => caches.delete(clave))
            );
        })
    );
});

/* FUNCIONAMIENTO SIN CONEXIÓN */

self.addEventListener("fetch", evento => {

    const solicitud = evento.request;
    const url = new URL(solicitud.url);
    const ambito = new URL(self.registration.scope);

    if (
        solicitud.method !== "GET" ||
        url.origin !== self.location.origin ||
        !url.pathname.startsWith(ambito.pathname)
    ) {
        return;
    }

    evento.respondWith((async () => {

        const cache = await caches.open(CACHE_NAME);

        const rutaInicio = new URL(
            "./index.html",
            ambito
        );

        const rutaPrivacidad = new URL(
            "./privacidad.html",
            ambito
        );

        /* RECONOCER LA PÁGINA DE INICIO */

        if (
            solicitud.mode === "navigate" &&
            (
                url.pathname === ambito.pathname ||
                url.pathname === rutaInicio.pathname
            )
        ) {
            const inicio = await cache.match(rutaInicio.href);

            if (inicio) {
                return inicio;
            }
        }

        /* RECONOCER LA POLÍTICA DE PRIVACIDAD */

        if (
            solicitud.mode === "navigate" &&
            url.pathname === rutaPrivacidad.pathname
        ) {
            const privacidad = await cache.match(
                rutaPrivacidad.href
            );

            if (privacidad) {
                return privacidad;
            }
        }

        /* BUSCAR ARCHIVOS EN CACHÉ */

        const respuesta = await cache.match(solicitud);

        if (respuesta) {
            return respuesta;
        }

        /* INTENTAR CONEXIÓN CON EL SERVIDOR */

        try {
            return await fetch(solicitud);
        } catch (error) {

            if (solicitud.mode === "navigate") {
                return new Response(
                    "Esta página no está disponible sin conexión.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain; charset=utf-8"
                        }
                    }
                );
            }

            return Response.error();
        }

    })());

});
