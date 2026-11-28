import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BedDouble, CalendarDays, ChevronRight, LayoutDashboard, LoaderCircle, Settings2, Sparkles, Wallet } from 'lucide-react';
import { modules, operations, type Operation, type Field } from './operations';
import { requestApi, type ApiResult } from './api';
import { Result } from './results';
import './styles.css';
import './operations.css';

const icons = { pagamentos: Wallet, quartos: BedDouble, reservas: CalendarDays, interno: Settings2 };
function InputField({ field }: { field: Field }) {
  return <label className="operation-field"><span>{field.label}{field.required && <b aria-label="obrigatório"> *</b>}</span>{field.options ? <select aria-label={field.label} name={field.name} required={field.required} defaultValue={field.defaultValue ?? ''}>{!field.required && <option value="">Todos / não informar</option>}{field.required && !field.defaultValue && <option value="" disabled>Selecione</option>}{field.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input aria-label={field.label} name={field.name} type={field.type ?? 'text'} required={field.required} min={field.type === 'number' ? field.min ?? 1 : undefined} step={field.type === 'number' ? field.step ?? 1 : undefined} inputMode={field.format === 'currency' ? 'decimal' : undefined} placeholder={field.placeholder} defaultValue={field.defaultValue}/> }<small>{field.name}{field.hint ? ` · ${field.hint}` : ''}</small></label>;
}
function OperationPanel({ operation }: { operation: Operation }) {
  const [response, setResponse] = useState<ApiResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<Record<string, string> | null>(null);
  const controller = useRef<AbortController | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!confirming) return;
    confirmRef.current?.focus();
    const handler = (event: KeyboardEvent) => { if (event.key === 'Escape') { setConfirming(null); submitRef.current?.focus(); } };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [confirming]);
  async function execute(values: Record<string, string>) {
    setConfirming(null); setError(''); setResponse(null); setPending(true);
    controller.current?.abort();
    const active = new AbortController(); controller.current = active;
    try { setResponse(await requestApi(operation, values, active.signal)); }
    catch (failure) { if (!active.signal.aborted) setError(failure instanceof Error ? failure.message : 'Não foi possível concluir a solicitação.'); }
    finally { if (!active.signal.aborted) setPending(false); }
  }
  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(Array.from(new FormData(event.currentTarget).entries()).map(([key, value]) => [key, String(value)]));
    if (operation.atLeastOne && !operation.atLeastOne.some(key => values[key])) { setError('Informe pelo menos um dos parâmetros de identificação ou seleção.'); setResponse(null); return; }
    if (operation.mutation) setConfirming(values); else void execute(values);
  }
  return <section className="operation-panel"><div className="operation-header"><span className="rf-tag">{operation.rf}</span><h2>{operation.title}</h2><p>{operation.description}</p><div className="endpoint"><span className={`http-method method-${operation.method.toLowerCase()}`}>{operation.method}</span><code>{operation.path}</code></div></div>
    <form onSubmit={submit}><fieldset disabled={pending || !!confirming}><legend className="sr-only">Parâmetros da operação</legend><div className="operation-fields">{operation.fields.map(field => <InputField key={field.name} field={field}/>)}</div><div className="operation-submit"><button ref={submitRef} className="primary-button" type="submit">{pending ? <><LoaderCircle className="spin" size={17}/>Executando…</> : operation.action}</button><span>{operation.mutation ? 'Esta operação altera dados no banco.' : 'Parâmetros e filtros processados pelo back-end.'}</span></div></fieldset></form>
    {confirming && <section className="confirm-box" aria-label="Confirmar operação"><h3>Confirmar {operation.title.toLocaleLowerCase('pt-BR')}?</h3><p>{operation.confirmation ?? operation.description}</p><dl>{operation.fields.filter(field => confirming[field.name]).map(field => <div key={field.name}><dt>{field.label}</dt><dd>{field.format === 'currency' ? Number(confirming[field.name]).toLocaleString('pt-BR', {style:'currency',currency:'BRL'}) : confirming[field.name]}</dd></div>)}</dl><div className="confirm-actions"><button ref={confirmRef} className="secondary-button" onClick={() => {setConfirming(null);submitRef.current?.focus();}}>Voltar</button><button className="primary-button" onClick={() => void execute(confirming)}>Confirmar execução</button></div></section>}
    <div className="operation-result" aria-busy={pending} aria-live="polite">{pending ? <div className="result-placeholder"><LoaderCircle size={22} className="spin"/><p>Aguardando resposta da API…</p></div> : error ? <div className="api-error" role="alert"><strong>Não foi possível concluir</strong><p>{error}</p></div> : response ? <><div className="result-meta"><span>RESPOSTA DO BACK-END</span><span>HTTP {response.status} · {response.receivedAt}</span></div><code className="executed-route">{operation.method} {response.url}</code><Result data={response.data}/></> : <div className="result-placeholder"><Settings2 size={23}/><p>{operation.fields.length ? 'Preencha os parâmetros e execute a operação.' : 'Execute a consulta para carregar os dados atuais.'}</p><small>O resultado retornado pela API aparecerá aqui.</small></div>}</div>
  </section>;
}
function routeFromHash() { return location.hash.slice(1).split('/'); }
function App() {
  const [route, setRoute] = useState(routeFromHash);
  useEffect(() => { const update = () => setRoute(routeFromHash()); window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, []);
  const module = modules.find(item => item.id === route[0]);
  const available = module ? operations.filter(operation => operation.module === module.id) : [];
  const selected = available.find(operation => operation.id === route[1]) ?? available[0];
  return <div className="app-shell"><aside className="sidebar"><a href="#" className="brand" aria-label="Hotel, início"><span className="brand-symbol">h<span>·</span></span><span>hotel<span className="brand-caption">GESTÃO & HOSPITALIDADE</span></span></a><div className="property"><span className="property-icon"><BedDouble size={19}/></span><div>Unidade principal<small>Central de operações</small></div></div><p className="nav-label">ESPAÇO DE TRABALHO</p><nav aria-label="Menu principal"><a href="#" className={!module ? 'active' : ''}><LayoutDashboard size={19}/>Início</a>{modules.map(item => {const Icon = icons[item.id]; return <a href={`#${item.id}`} key={item.id} className={module?.id === item.id ? 'active' : ''}><Icon size={19}/>{item.name}</a>;})}</nav><div className="sidebar-note"><Sparkles size={18}/><p>Hospitalidade nos detalhes.<span>Clareza em cada decisão.</span></p></div><div className="sidebar-bottom"><a className="api-docs" href="/api/docs" target="_blank" rel="noreferrer">Documentação da API</a><div className="profile"><span className="avatar">RC</span><div>Recepção<small>Operações via API</small></div></div></div></aside>
    <div className="workspace"><header className="topbar"><div className="breadcrumb">Operação<span>/</span><strong>{module?.name ?? 'Início'}</strong></div><span className="connection-label">FastAPI · PostgreSQL</span></header><main><section className="page-heading"><div><p className="eyebrow">{module ? 'REQUISITOS FUNCIONAIS & ROTAS' : 'CENTRAL DE OPERAÇÕES'}</p><h1>{module?.name ?? 'Cada operação, no seu lugar.'}</h1><p className="subtitle">{module?.description ?? 'Escolha uma área para consultar e gerenciar os dados do hotel.'}</p></div><span className="edition">HOTEL<b>ROSA & PÉROLA</b></span></section>
      {!module ? <><div className="module-grid">{modules.map(item => {const Icon = icons[item.id]; const entries = operations.filter(operation => operation.module === item.id); return <a key={item.id} className="module-card" href={`#${item.id}`}><div className="module-card-top"><span className="module-icon"><Icon size={28} strokeWidth={1.4}/></span><ChevronRight size={20}/></div><p className="eyebrow">{item.folder}</p><h2>{item.name}</h2><p>{item.description}</p><div className="module-rfs">{Array.from(new Set(entries.map(operation => operation.rf))).map(rf => <span className="rf-tag" key={rf}>{rf}</span>)}</div><div className="module-card-footer">{entries.length} operações disponíveis<span>Acessar área</span></div></a>;})}</div><div className="welcome-note"><Sparkles size={21}/><div><h3>Informação direto da fonte.</h3><p>Consultas, cálculos e alterações usam as rotas da aplicação. Cada operação identifica o requisito funcional, o método HTTP e os parâmetros enviados.</p></div></div></> : <div className="module-layout"><nav className="operation-nav" aria-label="Operações da área">{available.map(operation => <a key={operation.id} href={`#${module.id}/${operation.id}`} aria-current={selected?.id === operation.id ? 'page' : undefined}><span>{operation.rf}</span><strong>{operation.title}</strong><small>{operation.method}</small></a>)}</nav>{selected && <OperationPanel key={selected.id} operation={selected}/>}</div>}
      <footer className="page-footer"><span>hotel<span className="footer-dot">·</span><span>Gestão com cuidado.</span></span><span>Dados e regras de negócio fornecidos pela API</span></footer></main></div></div>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
