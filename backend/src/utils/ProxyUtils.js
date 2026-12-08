import { HttpsProxyAgent } from "https-proxy-agent";

// Crée l'agent proxy des appels Jira, ou retourne undefined pour un appel direct
// quand le proxy n'est pas configuré ou contient encore une valeur d'exemple (ex. "your-proxy-host").
export function createJiraProxyAgent(proxyHost, proxyPort) {
    const host = String(proxyHost ?? "").trim();
    const port = String(proxyPort ?? "").trim();
    if (!host) {return undefined;}

    const proxyUrl = port ? `http://${host}:${port}` : `http://${host}`;
    try {
        new URL(proxyUrl);
    } catch {
        console.warn(`Proxy ignoré : PROXY_HOST/PROXY_PORT invalides (${proxyUrl}). Les appels Jira partent en direct.`);
        return undefined;
    }
    return new HttpsProxyAgent(proxyUrl);
}
