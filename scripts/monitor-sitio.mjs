// Revisa si el sitio publicado está en línea, redirige a HTTPS y tiene un
// certificado válido con margen de renovación. Sale con código 1 si algo falla.
import tls from "node:tls";

const SITIO = {
  hosts: ["regenesis.com.ar", "www.regenesis.com.ar"],
  http: "http://regenesis.com.ar/",
  marcador: "Regénesis",
  diasMinimos: 14,
  timeoutMs: 15000,
};

const ERRORES_CONOCIDOS = {
  CERT_HAS_EXPIRED: "el certificado está vencido",
  CERT_NOT_YET_VALID: "el certificado todavía no es válido",
  DEPTH_ZERO_SELF_SIGNED_CERT: "el certificado es autofirmado",
  SELF_SIGNED_CERT_IN_CHAIN: "la cadena de certificados no es de confianza",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "no se pudo verificar el certificado",
  ERR_TLS_CERT_ALTNAME_INVALID: "el certificado no coincide con el dominio",
  ENOTFOUND: "el dominio no existe en DNS",
  EAI_AGAIN: "falló la consulta de DNS",
  ECONNREFUSED: "la conexión fue rechazada",
  ETIMEDOUT: "la conexión no respondió a tiempo",
  TimeoutError: `no respondió en ${SITIO.timeoutMs / 1000} segundos`,
};

const problemas = [];
const correctos = [];

function describirError(error) {
  const codigo = error?.cause?.code ?? error?.code ?? error?.name;
  return ERRORES_CONOCIDOS[codigo] ?? error?.cause?.message ?? error?.message ?? String(error);
}

async function revisarPagina(url) {
  try {
    const respuesta = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(SITIO.timeoutMs),
      headers: { "user-agent": "monitoreo-regenesis" },
    });
    const html = await respuesta.text();

    if (respuesta.status !== 200) {
      problemas.push(`${url} respondió ${respuesta.status} (se esperaba 200).`);
    } else if (!html.includes(SITIO.marcador)) {
      problemas.push(`${url} respondió 200 pero no parece el sitio (falta «${SITIO.marcador}»).`);
    } else {
      correctos.push(`${url} responde 200 y muestra el contenido esperado.`);
    }
  } catch (error) {
    problemas.push(`${url} no respondió: ${describirError(error)}.`);
  }
}

async function revisarRedireccionHttps() {
  try {
    const respuesta = await fetch(SITIO.http, {
      redirect: "manual",
      signal: AbortSignal.timeout(SITIO.timeoutMs),
      headers: { "user-agent": "monitoreo-regenesis" },
    });
    const destino = respuesta.headers.get("location") ?? "";
    const redirige =
      [301, 302, 307, 308].includes(respuesta.status) &&
      /^https:\/\/(www\.)?regenesis\.com\.ar(\/|$)/.test(destino);

    if (redirige) {
      correctos.push(`${SITIO.http} redirige a HTTPS.`);
    } else {
      problemas.push(
        `${SITIO.http} no redirige a HTTPS (respondió ${respuesta.status}${destino ? ` hacia ${destino}` : ""}).`,
      );
    }
  } catch (error) {
    problemas.push(`${SITIO.http} no respondió: ${describirError(error)}.`);
  }
}

function revisarCertificado(host) {
  return new Promise((resolve) => {
    let terminado = false;
    let socket;

    const finalizar = (error = null) => {
      if (terminado) return;
      terminado = true;
      socket?.destroy();
      if (error) {
        problemas.push(`Certificado de ${host}: ${error}.`);
      }
      resolve();
    };

    socket = tls.connect({ host, port: 443, servername: host, timeout: SITIO.timeoutMs }, () => {
      const certificado = socket.getPeerCertificate();
      const errorIdentidad = tls.checkServerIdentity(host, certificado);

      if (errorIdentidad) {
        finalizar(describirError(errorIdentidad));
        return;
      }

      const vence = new Date(certificado.valid_to);
      const dias = Math.floor((vence.getTime() - Date.now()) / 86_400_000);
      const fecha = vence.toLocaleDateString("es-AR", { timeZone: "UTC" });

      if (Number.isNaN(vence.getTime())) {
        finalizar("no se pudo leer la fecha de vencimiento");
      } else if (dias < 0) {
        finalizar(`venció el ${fecha}`);
      } else if (dias < SITIO.diasMinimos) {
        finalizar(`vence en ${dias} días (${fecha}); quedan menos de ${SITIO.diasMinimos}`);
      } else {
        correctos.push(`Certificado de ${host} válido hasta ${fecha} (${dias} días).`);
        finalizar();
      }
    });

    socket.on("timeout", () => finalizar("la conexión TLS no respondió a tiempo"));
    socket.on("error", (error) => finalizar(describirError(error)));
  });
}

const fechaRevision = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Argentina/Buenos_Aires",
}).format(new Date());

for (const host of SITIO.hosts) {
  await revisarPagina(`https://${host}/`);
}
await revisarRedireccionHttps();
await Promise.all(SITIO.hosts.map((host) => revisarCertificado(host)));

console.log(`Revisión del sitio — ${fechaRevision}`);
for (const mensaje of correctos) console.log(`OK: ${mensaje}`);
for (const mensaje of problemas) console.log(`FALLA: ${mensaje}`);

if (problemas.length > 0) {
  console.log(`\nResultado: ${problemas.length} problema(s) detectado(s).`);
  process.exit(1);
}

console.log("\nResultado: sitio y certificado OK.");
