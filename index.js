const apiPath = "/api/remitos-sin-conductor";
const headers = { "Cache-Control": "no-store" };

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== apiPath) {
      return env.ASSETS.fetch(request);
    }
    if (request.method !== "GET") {
      return new Response(null, { status: 405, headers: { ...headers, Allow: "GET" } });
    }
    if (!env.DROPBOX_JSON_URL) {
      return Response.json({ error: "Falta configurar DROPBOX_JSON_URL en el Worker." }, { status: 503, headers });
    }
    try {
      const source = new URL(env.DROPBOX_JSON_URL.trim());
      source.searchParams.set("dl", "1");
      const response = await fetch(source, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Array.isArray(data.registros) || data.cantidadRegistros !== data.registros.length ||
          !Number.isFinite(Date.parse(data.actualizado)) ||
          !data.registros.every(row => row && typeof row === "object" && !Array.isArray(row))) {
        throw new Error();
      }
      return Response.json(data, { headers });
    } catch {
      return Response.json({ error: "No se pudo leer el JSON de Dropbox. Revisá el enlace y el archivo." }, { status: 502, headers });
    }
  }
};
