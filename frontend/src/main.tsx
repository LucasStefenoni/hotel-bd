import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownLeft, ArrowUpRight, BedDouble, CalendarDays, ChevronDown, ChevronRight, CircleHelp, DoorOpen, LayoutDashboard, ListFilter, Search, SlidersHorizontal, Sparkles, Users, Wallet, X } from 'lucide-react';
import './styles.css';

type Status = 'Em hospedagem' | 'Confirmada' | 'Finalizada' | 'Cancelada';
type Reservation = { id: number; name: string; room: number; category: string; start: string; end: string; status: Status; rate: number; nights: number; paid: number; consumption: number; inclusive?: boolean };
const reservations: Reservation[] = [
  { id: 900017, name: 'Renata Moura Campos', room: 205, category: 'Premium', start: '24 nov', end: '27 nov', status: 'Em hospedagem', rate: 700, nights: 3, paid: 2100, consumption: 148 },
  { id: 900018, name: 'Sérgio Pires Santana', room: 206, category: 'Premium', start: '23 nov', end: '27 nov', status: 'Em hospedagem', rate: 725, nights: 4, paid: 2900, consumption: 210, inclusive: true },
  { id: 900013, name: 'Mariana Teixeira Lopes', room: 201, category: 'Premium', start: '26 nov', end: '29 nov', status: 'Em hospedagem', rate: 600, nights: 3, paid: 1800, consumption: 92 },
  { id: 900014, name: 'Nicolas Ribeiro Melo', room: 202, category: 'Premium', start: '25 nov', end: '30 nov', status: 'Em hospedagem', rate: 625, nights: 5, paid: 3125, consumption: 185, inclusive: true },
  { id: 900015, name: 'Olívia Barros Cardoso', room: 203, category: 'Premium', start: '24 nov', end: '01 dez', status: 'Em hospedagem', rate: 650, nights: 7, paid: 4550, consumption: 76 },
  { id: 900016, name: 'Paulo César Andrade', room: 204, category: 'Premium', start: '23 nov', end: '02 dez', status: 'Em hospedagem', rate: 675, nights: 9, paid: 6075, consumption: 129, inclusive: true },
  { id: 900019, name: 'Tatiana Alves Reis', room: 101, category: 'Padrão', start: '04 dez', end: '07 dez', status: 'Confirmada', rate: 350, nights: 3, paid: 525, consumption: 0 },
  { id: 900020, name: 'Vitor Hugo Fonseca', room: 102, category: 'Padrão', start: '07 dez', end: '11 dez', status: 'Confirmada', rate: 375, nights: 4, paid: 750, consumption: 0, inclusive: true },
  { id: 900009, name: 'Isabela Lima Siqueira', room: 307, category: 'Presidencial', start: '25 nov', end: '27 nov', status: 'Finalizada', rate: 1600, nights: 2, paid: 3200, consumption: 0 },
  { id: 900025, name: 'Ana Clara Monteiro', room: 210, category: 'Premium', start: '07 dez', end: '10 dez', status: 'Cancelada', rate: 825, nights: 3, paid: 0, consumption: 0 },
];
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function Badge({ status }: { status: Status }) {
  return <span className={`badge status-${status === 'Em hospedagem' ? 'staying' : status === 'Confirmada' ? 'confirmed' : status === 'Finalizada' ? 'done' : 'cancelled'}`}>{status}</span>;
}

function App() {
  const [page, setPage] = useState<'overview' | 'reservations'>(() => location.hash === '#reservas' ? 'reservations' : 'overview');
  const [tab, setTab] = useState('Em hospedagem');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas as categorias');
  const [status, setStatus] = useState('Todas as situações');
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [help, setHelp] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { const sync = () => setPage(location.hash === '#reservas' ? 'reservations' : 'overview'); window.addEventListener('hashchange', sync); return () => window.removeEventListener('hashchange', sync); }, []);
  useEffect(() => {
    if (!selected && !help) return;
    opener.current = document.activeElement as HTMLElement;
    closeRef.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setSelected(null); setHelp(false); }
      if (event.key === 'Tab') {
        const dialog = document.querySelector('[role="dialog"]');
        const buttons = dialog?.querySelectorAll<HTMLElement>('button, a[href], input, select');
        if (!buttons?.length) return;
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('keydown', keydown); opener.current?.focus(); };
  }, [selected, help]);
  const overview = page === 'overview';
  const filtered = reservations.filter(r => {
    const term = query.toLocaleLowerCase('pt-BR');
    return `${r.name} ${r.id} ${r.room}`.toLocaleLowerCase('pt-BR').includes(term)
      && (category === 'Todas as categorias' || category === r.category)
      && (overview ? (tab === 'Em hospedagem' ? r.status === 'Em hospedagem' : tab === 'Saídas de hoje' ? r.status === 'Em hospedagem' && r.end === '27 nov' : false) : status === 'Todas as situações' || status === r.status);
  });
  return <div className="app-shell">
    <aside className="sidebar">
      <a href="#" className="brand" aria-label="Hotel, visão geral"><span className="brand-symbol">h<span>·</span></span><span>hotel<span className="brand-caption">GESTÃO & HOSPITALIDADE</span></span></a>
      <div className="property"><span className="property-icon"><BedDouble size={19}/></span><div>Unidade principal<small>30 acomodações</small></div></div>
      <p className="nav-label">ESPAÇO DE TRABALHO</p>
      <nav aria-label="Menu principal">
        <a href="#" className={overview ? 'active' : ''}><LayoutDashboard size={19}/>Visão geral</a>
        <a href="#reservas" className={!overview ? 'active' : ''}><CalendarDays size={19}/>Reservas<span className="nav-count">30</span></a>
      </nav>
      <div className="sidebar-note"><Sparkles size={18}/><p>Hospitalidade nos detalhes.<span>Clareza em cada decisão.</span></p></div>
      <div className="sidebar-bottom"><button onClick={() => setHelp(true)}><CircleHelp size={18}/>Sobre esta prévia</button><div className="profile"><span className="avatar">RC</span><div>Recepção<small>Ambiente demonstrativo</small></div></div></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="breadcrumb">Operação <span>/</span> <strong>{overview ? 'Visão geral' : 'Reservas'}</strong></div><div className="topbar-right"><span className="demo-tag">PRÉVIA VISUAL</span><span className="date"><CalendarDays size={16}/>27 de novembro, 2026</span></div></header>
      <main>
        <section className="page-heading"><div><p className="eyebrow">{overview ? 'SEXTA-FEIRA, 27 DE NOVEMBRO' : 'CADA ESTADIA, EM SEU LUGAR'}</p><h1>{overview ? 'Tudo pronto para receber.' : 'Reservas'}</h1><p className="subtitle">{overview ? 'Um olhar sobre o dia. Mais tempo para cuidar de quem chega.' : 'Acompanhe as estadias e encontre os detalhes de cada reserva.'}</p></div><span className="edition">ESTUDO DE INTERFACE <b>01 / DESKTOP</b></span></section>
        {overview && <>
          <section className="metrics" aria-label="Resumo do dia">{[
            { label: 'Chegadas de hoje', value: '00', icon: ArrowDownLeft, note: 'Próxima chegada em 04 dez', tag: 'Check-in' },
            { label: 'Saídas pendentes', value: '02', icon: ArrowUpRight, note: '4 checkouts já concluídos', tag: 'Checkout' },
            { label: 'Em hospedagem', value: '06', icon: Users, note: 'Estadias em andamento', tag: 'Agora' },
            { label: 'Quartos disponíveis', value: '14', icon: DoorOpen, note: '6 em manutenção · 4 em limpeza', tag: 'Inventário' },
          ].map(m => <article className="metric" key={m.label}><div className="metric-top"><span>{m.label}</span><m.icon size={18}/></div><div className="metric-value">{m.value}<span>{m.tag}</span></div><p>{m.note}</p></article>)}</section>
          <section className="availability"><div className="section-heading"><div><p className="eyebrow">ACOMODAÇÕES</p><h2>Espaço para novas histórias.</h2></div><span className="muted">Disponibilidade atual por categoria</span></div><div className="room-cards">{[
            { name: 'Padrão', available: 10, total: 10, price: 350, description: 'O essencial, com conforto.', className: 'standard' },
            { name: 'Premium', available: 2, total: 10, price: 600, description: 'Mais espaço para ficar.', className: 'premium' },
            { name: 'Presidencial', available: 2, total: 10, price: 1000, description: 'Uma experiência singular.', className: 'presidential' },
          ].map(room => <article key={room.name} className={`room-card ${room.className}`}><div className="room-card-head"><span className="room-drawing"><BedDouble size={27} strokeWidth={1.2}/></span><span className={`availability-label ${room.available <= 2 ? 'scarce' : ''}`}>{room.available <= 2 ? `Restam ${room.available} quartos` : 'Disponível'}</span></div><h3>{room.name}</h3><p>{room.description}</p><div className="room-card-bottom"><span><b>{String(room.available).padStart(2, '0')}</b><small> / {room.total} disponíveis</small></span><span className="room-price">a partir de <strong>{money(room.price)}</strong><small>/ diária</small></span></div><div className="capacity" aria-label={`${room.available} de ${room.total} quartos disponíveis`}>{Array.from({length:10}, (_, i) => <span key={i} className={i < room.available ? 'filled' : ''}/>)}</div></article>)}</div></section>
        </>}
        <section className="reservations-panel"><div className="section-heading"><div><p className="eyebrow">{overview ? 'O RITMO DO DIA' : 'ACOMPANHAMENTO'}</p><h2>{overview ? 'Na recepção' : 'Todas as reservas'}</h2></div>{overview ? <a href="#reservas" className="text-link">Ver reservas</a> : <span className="sample-note">Recorte demonstrativo · 10 de 30 reservas</span>}</div>
          {overview && <div className="tabs" role="tablist" aria-label="Movimentação do dia">{['Em hospedagem', 'Saídas de hoje', 'Chegadas de hoje'].map(t => <button key={t} role="tab" id={`tab-${t.replaceAll(' ', '-')}`} aria-controls="reservation-results" aria-selected={tab === t} onClick={() => setTab(t)}>{t}<span>{t === 'Em hospedagem' ? '6' : t === 'Saídas de hoje' ? '2' : '0'}</span></button>)}</div>}
          <div className="filters"><label className="search"><Search size={17}/><input aria-label="Buscar reserva" placeholder="Buscar hóspede, reserva ou quarto" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button aria-label="Limpar busca" onClick={() => setQuery('')}><X size={15}/></button>}</label><div className="filter-select"><SlidersHorizontal size={16}/><select aria-label="Categoria" value={category} onChange={e => setCategory(e.target.value)}>{['Todas as categorias', 'Padrão', 'Premium', 'Presidencial'].map(c => <option key={c}>{c}</option>)}</select><ChevronDown size={14}/></div>{!overview && <div className="filter-select"><ListFilter size={16}/><select aria-label="Situação" value={status} onChange={e => setStatus(e.target.value)}>{['Todas as situações', 'Em hospedagem', 'Confirmada', 'Finalizada', 'Cancelada'].map(s => <option key={s}>{s}</option>)}</select><ChevronDown size={14}/></div>}<span className="result-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'reserva' : 'reservas'}</span></div>
          <div id="reservation-results" role={overview ? 'tabpanel' : undefined} aria-labelledby={overview ? `tab-${tab.replaceAll(' ', '-')}` : undefined}><table><thead><tr><th>Hóspede / Reserva</th><th>Acomodação</th><th>Entrada</th><th>Saída</th><th>Situação</th><th><span className="sr-only">Detalhes</span></th></tr></thead><tbody>{filtered.map(r => <tr key={r.id}><td><div className="guest"><span className="guest-avatar">{r.name.split(' ').map(n => n[0]).slice(0,2).join('')}</span><div><button className="guest-name" onClick={() => setSelected(r)}>{r.name}</button><small>#{r.id}</small></div></div></td><td><span className="room-number">{r.room}</span><span className="category-name">{r.category}</span></td><td>{r.start}<small>2026</small></td><td>{r.end}<small>2026</small></td><td><Badge status={r.status}/></td><td><button className="details-button" aria-label={`Ver reserva de ${r.name}`} onClick={() => setSelected(r)}><ChevronRight size={18}/></button></td></tr>)}</tbody></table>{!filtered.length && <div className="empty"><CalendarDays size={28}/><h3>{overview && tab === 'Chegadas de hoje' && !query && category === 'Todas as categorias' ? 'Nenhuma chegada prevista para hoje.' : 'Nenhuma reserva encontrada.'}</h3><p>{overview && tab === 'Chegadas de hoje' ? 'A próxima chegada da demonstração está prevista para 04 de dezembro.' : 'Experimente outro nome, quarto ou combinação de filtros.'}</p></div>}</div>
          <div className="table-footer"><span>Dados ilustrativos inspirados na carga do banco.</span>{!overview && (query || category !== 'Todas as categorias' || status !== 'Todas as situações') && <button className="text-link" onClick={() => {setQuery('');setCategory('Todas as categorias');setStatus('Todas as situações');}}>Limpar filtros</button>}<span>27 nov 2026</span></div>
        </section>
        <footer className="page-footer"><span>hotel<span className="footer-dot">·</span> <span>Gestão com cuidado.</span></span><span>Estudo visual · Sem conexão com a API</span></footer>
      </main>
    </div>
    {(selected || help) && <div className="overlay" onClick={() => {setSelected(null);setHelp(false);}}><section className={`drawer ${help ? 'help-dialog' : ''}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={e => e.stopPropagation()}><button ref={closeRef} className="close-button" onClick={() => {setSelected(null);setHelp(false);}} aria-label="Fechar painel"><X size={21}/></button>{selected ? <><p className="eyebrow">RESERVA #{selected.id}</p><h2 id="dialog-title">A estadia em detalhes.</h2><Badge status={selected.status}/><div className="drawer-guest"><span className="guest-avatar"><Users size={23}/></span><div><h3>{selected.name}</h3><p>Hóspede responsável</p></div></div><div className="stay-details"><div><small>ACOMODAÇÃO</small><strong>{selected.room} · {selected.category}</strong></div><div><small>REGIME</small><strong>{selected.inclusive ? 'Tudo incluso' : 'Diárias + consumos'}</strong></div><div><small>ENTRADA</small><strong>{selected.start} 2026</strong></div><div><small>SAÍDA</small><strong>{selected.end} 2026</strong></div></div><div className="financial"><div className="financial-title"><Wallet size={18}/><h3>Resumo financeiro</h3></div><dl><div><dt>{selected.nights} diárias × {money(selected.rate)}</dt><dd>{money(selected.nights * selected.rate)}</dd></div><div><dt>Consumos{selected.inclusive ? ' · inclusos no pacote' : ''}</dt><dd>{money(selected.inclusive ? 0 : selected.consumption)}</dd></div><div><dt>Pagamentos registrados</dt><dd>− {money(selected.paid)}</dd></div><div className="balance"><dt>Saldo demonstrativo</dt><dd>{money(selected.status === 'Cancelada' ? 0 : selected.nights * selected.rate + (selected.inclusive ? 0 : selected.consumption) - selected.paid)}</dd></div></dl></div><div className="drawer-note"><Sparkles size={18}/><p>Prévia para avaliação visual.<span>Check-in, checkout e cancelamento serão conectados à API após a definição das telas.</span></p></div></> : <><p className="eyebrow">ESTUDO DE INTERFACE</p><h2 id="dialog-title">Um primeiro olhar.</h2><p className="help-copy">Esta prévia apresenta o tema Rosa & Pérola nas telas de Visão geral e Reservas, com foco em desktop.</p><p className="help-copy">Você pode navegar entre as telas, buscar hóspedes, filtrar reservas e abrir seus detalhes. Os dados foram adaptados para a demonstração; nenhuma operação altera o banco.</p><p className="help-copy">Para avaliar: contraste e cores, tamanho dos textos, densidade das tabelas e facilidade para encontrar as informações.</p><button className="primary-button" onClick={() => setHelp(false)}>Continuar explorando</button></>}</section></div>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
