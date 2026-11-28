import type { Operation } from './operations';
export type ApiResult = { data: unknown; status: number; url: string; receivedAt: string };
export async function requestApi(operation: Operation, values: Record<string, string>, signal?: AbortSignal): Promise<ApiResult> {
  let path = operation.path;
  const query = new URLSearchParams();
  const body: Record<string, string | number | boolean> = {};
  for (const field of operation.fields) {
    const value = values[field.name];
    if (value === undefined || value === '') continue;
    if (field.location === 'path') path = path.replace(`{${field.name}}`, encodeURIComponent(value));
    else if (field.location === 'body') body[field.name] = field.type === 'number' ? Number(value) : field.boolean ? value === 'true' : value;
    else query.set(field.name, value);
  }
  const url = `/api${path}${query.size ? `?${query.toString()}` : ''}`;
  let response: Response;
  try {
    response = await fetch(url, {method: operation.method, signal, cache: 'no-store', headers: { Accept: 'application/json', ...(Object.keys(body).length ? { 'Content-Type': 'application/json' } : {}) }, ...(Object.keys(body).length ? { body: JSON.stringify(body) } : {})});
  } catch (failure) {
    if (signal?.aborted) throw failure;
    throw new Error('API indisponível. Verifique se o back-end está rodando e se HOTEL_API_TARGET está correto.');
  }
  const text = await response.text();
  let data: unknown;
  try { data = text ? JSON.parse(text) : null; }
  catch { throw new Error(`HTTP ${response.status}: a API retornou uma resposta não JSON. Verifique os logs do back-end e a configuração do proxy.`); }
  if (!response.ok) {
    const detail = typeof data === 'object' && data !== null && 'detail' in data ? data.detail : data;
    const message = Array.isArray(detail) ? detail.map(error => `${error.loc?.join(' / ') ?? 'Parâmetro'}: ${error.msg ?? JSON.stringify(error)}`).join('; ') : typeof detail === 'string' ? detail : JSON.stringify(detail);
    throw new Error(`HTTP ${response.status} · ${message || response.statusText}`);
  }
  return { data, status: response.status, url: url.replace(/^\/api/, ''), receivedAt: new Date().toLocaleTimeString('pt-BR') };
}
