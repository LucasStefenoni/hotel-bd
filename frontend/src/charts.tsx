import { useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  buildResultInsights,
  type BarsSection,
  type DonutSection,
  type GaugeSection,
  type RoomChip,
  type RoomMapSection,
  type StackedSection,
  type VisualSection,
} from './result-charts';

const MAX_BARS_COLLAPSED = 8;

function DonutChart({ section }: { section: DonutSection }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const total = section.segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const activeSegment = section.segments.find(s => s.id === activeId) ?? null;

  let accumulated = 0;
  const slices = section.segments.map(segment => {
    const fraction = total > 0 ? segment.value / total : 0;
    const rawLength = fraction * circumference;
    const gap = section.segments.length > 1 ? Math.min(2.5, rawLength * 0.25) : 0;
    const dashLength = Math.max(0, rawLength - gap);
    const offset = -accumulated;
    accumulated += rawLength;
    return { segment, dashLength, offset };
  });

  return (
    <article className="chart-card">
      <div className="chart-card-head">
        <div>
          <h3>{section.title}</h3>
          <p>{section.subtitle}</p>
        </div>
      </div>
      {section.segments.length === 0 ? (
        <p className="chart-empty">Sem valores positivos para compor o gráfico.</p>
      ) : (
        <div className="donut-layout">
          <div className="donut-figure">
            <svg viewBox="0 0 160 160" role="img" aria-label={section.title}>
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#f4eaee"
                strokeWidth="20"
              />
              <g transform="rotate(-90 80 80)">
                {slices.map(({ segment, dashLength, offset }) => {
                  const isActive = activeId === segment.id;
                  const dimmed = activeId !== null && !isActive;
                  return (
                    <circle
                      key={segment.id}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth={isActive ? 23 : 20}
                      strokeDasharray={`${dashLength} ${circumference}`}
                      strokeDashoffset={offset}
                      opacity={dimmed ? 0.4 : 1}
                      style={{ cursor: 'pointer', transition: 'opacity .15s, stroke-width .15s' }}
                      onMouseEnter={() => setActiveId(segment.id)}
                      onMouseLeave={() => setActiveId(null)}
                    >
                      <title>{`${segment.label}: ${segment.formattedValue} (${segment.sharePercent}%)`}</title>
                    </circle>
                  );
                })}
              </g>
            </svg>
            <div className="donut-center">
              <strong>
                {activeSegment
                  ? `${activeSegment.sharePercent.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
                  : section.totalValue}
              </strong>
              <span>{activeSegment ? activeSegment.label : section.totalLabel}</span>
            </div>
          </div>
          <ul className="donut-legend">
            {section.segments.map(segment => {
              const isActive = activeId === segment.id;
              return (
                <li
                  key={segment.id}
                  className={isActive ? 'is-active' : undefined}
                  onMouseEnter={() => setActiveId(segment.id)}
                  onMouseLeave={() => setActiveId(null)}
                >
                  <button
                    type="button"
                    className="legend-row"
                    onFocus={() => setActiveId(segment.id)}
                    onBlur={() => setActiveId(null)}
                  >
                    <span className="legend-swatch" style={{ backgroundColor: segment.color }} />
                    <span className="legend-name">{segment.label}</span>
                    <span className="legend-metrics">
                      <b>{segment.formattedValue}</b>
                      <small>
                        {segment.sharePercent.toLocaleString('pt-BR', {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}
                        %
                        {segment.secondaryFormatted ? ` · ${segment.secondaryFormatted}` : ''}
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}

function HorizontalBarChart({ section }: { section: BarsSection }) {
  const [mode, setMode] = useState<'primary' | 'secondary'>('primary');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!section.alternate) setMode('primary');
    setExpanded(false);
  }, [section]);

  const activeItems =
    mode === 'secondary' && section.alternate ? section.alternate.items : section.items;
  const visibleItems = expanded ? activeItems : activeItems.slice(0, MAX_BARS_COLLAPSED);
  const maxValue = Math.max(...activeItems.map(item => item.value), 0);

  return (
    <article className="chart-card">
      <div className="chart-card-head">
        <div>
          <h3>{section.title}</h3>
          <p>{section.subtitle}</p>
        </div>
        {section.alternate && (
          <div className="chart-toggle" role="group" aria-label="Métrica do gráfico">
            <button
              type="button"
              aria-pressed={mode === 'primary'}
              onClick={() => setMode('primary')}
            >
              {section.alternate.primaryLabel}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'secondary'}
              onClick={() => setMode('secondary')}
            >
              {section.alternate.secondaryLabel}
            </button>
          </div>
        )}
      </div>

      <div className="bar-list">
        {visibleItems.map(item => {
          const widthPct = maxValue > 0 ? Math.max((item.value / maxValue) * 100, item.value > 0 ? 3 : 0) : 0;
          return (
            <div className="bar-row" key={item.id}>
              <div className="bar-row-meta">
                <div className="bar-row-title">
                  <span>{item.label}</span>
                  {item.sublabel && <small className="bar-tag">{item.sublabel}</small>}
                </div>
                <div className="bar-row-values">
                  <strong>{item.formattedValue}</strong>
                  <span>
                    {item.sharePercent.toLocaleString('pt-BR', {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}
                    %
                    {item.secondaryLabel ? ` · ${item.secondaryLabel}` : ''}
                  </span>
                </div>
              </div>
              <div className="bar-track" aria-hidden="true">
                <div
                  className="bar-fill"
                  style={{ width: `${widthPct}%`, backgroundColor: item.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {activeItems.length > MAX_BARS_COLLAPSED && (
        <button
          type="button"
          className="chart-expand"
          onClick={() => setExpanded(prev => !prev)}
        >
          {expanded
            ? `Mostrar apenas os ${MAX_BARS_COLLAPSED} primeiros`
            : `Mostrar todos os ${activeItems.length} itens`}
        </button>
      )}
    </article>
  );
}

function StackedBarChart({ section }: { section: StackedSection }) {
  const maxTotal = Math.max(...section.items.map(item => item.total), 0);

  return (
    <article className="chart-card">
      <div className="chart-card-head">
        <div>
          <h3>{section.title}</h3>
          <p>{section.subtitle}</p>
        </div>
      </div>

      <div className="stacked-legend">
        {section.legend.map(entry => (
          <span key={entry.key}>
            <i style={{ backgroundColor: entry.color }} />
            {entry.label}
          </span>
        ))}
      </div>

      <div className="stacked-list">
        {section.items.map(item => {
          const trackScale = maxTotal > 0 ? (item.total / maxTotal) * 100 : 0;
          return (
            <div className="stacked-row" key={item.id}>
              <div className="stacked-row-head">
                <div className="stacked-row-title">
                  <strong>{item.label}</strong>
                  {item.badge && (
                    <span className={`stacked-badge tone-${item.badgeTone ?? 'neutral'}`}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="stacked-total">{item.totalLabel}</span>
              </div>
              <div className="stacked-track" aria-label={`${item.label}: ${item.totalLabel}`}>
                <div className="stacked-bar" style={{ width: `${trackScale}%` }}>
                  {item.segments.map(seg => {
                    const segPct = item.total > 0 ? (seg.value / item.total) * 100 : 0;
                    return (
                      <div
                        key={seg.key}
                        className="stacked-segment"
                        style={{ width: `${segPct}%`, backgroundColor: seg.color }}
                        title={`${seg.label}: ${seg.value.toLocaleString('pt-BR')}`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

function RoomMapChart({ section }: { section: RoomMapSection }) {
  const firstRoom = section.floors[0]?.rooms[0] ?? null;
  const [selected, setSelected] = useState<RoomChip | null>(firstRoom);

  useEffect(() => {
    setSelected(section.floors[0]?.rooms[0] ?? null);
  }, [section]);

  return (
    <article className="chart-card chart-card-wide">
      <div className="chart-card-head">
        <div>
          <h3>{section.title}</h3>
          <p>{section.subtitle}</p>
        </div>
        <div className="stacked-legend">
          {section.legend.map(item => (
            <span key={item.key}>
              <i style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      <div className="floor-map">
        {section.floors.map(group => (
          <div className="floor-row" key={group.floor}>
            <span className="floor-label">{group.floor}</span>
            <div className="floor-rooms">
              {group.rooms.map(room => {
                const isSelected = selected?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    className={`room-chip${isSelected ? ' is-selected' : ''}`}
                    style={{
                      color: room.color,
                      backgroundColor: room.bg,
                      borderColor: isSelected ? room.color : `${room.color}40`,
                    }}
                    onClick={() => setSelected(room)}
                    onMouseEnter={() => setSelected(room)}
                    title={`Quarto ${room.id} · ${room.category} · ${room.statusLabel}`}
                  >
                    <span className="room-chip-dot" style={{ backgroundColor: room.color }} />
                    <b>{room.id}</b>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="room-inspector" role="status">
          <div>
            <strong>Quarto {selected.id}</strong>
            <span>{selected.category}</span>
          </div>
          <div className="room-inspector-meta">
            <span
              className="room-status-pill"
              style={{ color: selected.color, backgroundColor: selected.bg }}
            >
              {selected.statusLabel}
            </span>
            <span>Diária: {selected.dailyRate}</span>
            <span>Capacidade: {selected.capacity} hósp.</span>
            <span>
              {selected.amenities.length > 0 ? selected.amenities.join(' · ') : 'Sem adicionais'}
            </span>
          </div>
        </div>
      )}
    </article>
  );
}

function OccupancyGauge({ section }: { section: GaugeSection }) {
  const { gauge } = section;
  const radius = 84;
  const halfCircumference = Math.PI * radius;
  const fillLength = (gauge.percent / 100) * halfCircumference;

  return (
    <article className="chart-card chart-card-wide">
      <div className="chart-card-head">
        <div>
          <h3>{section.title}</h3>
          <p>{section.subtitle}</p>
        </div>
        <span className="stacked-badge tone-neutral">{gauge.label}</span>
      </div>

      <div className="gauge-layout">
        <div className="gauge-figure">
          <svg viewBox="0 0 220 130" role="img" aria-label={`Taxa de ocupação de ${gauge.percent}%`}>
            <path
              d="M 26 110 A 84 84 0 0 1 194 110"
              fill="none"
              stroke="#f1e4e9"
              strokeWidth="18"
              strokeLinecap="round"
            />
            {gauge.percent > 0 && (
              <path
                d="M 26 110 A 84 84 0 0 1 194 110"
                fill="none"
                stroke="#a3486b"
                strokeWidth="18"
                strokeLinecap="round"
                strokeDasharray={`${fillLength} ${halfCircumference}`}
              />
            )}
            <text x="26" y="127" textAnchor="middle" className="gauge-tick">
              0%
            </text>
            <text x="110" y="16" textAnchor="middle" className="gauge-tick">
              50%
            </text>
            <text x="194" y="127" textAnchor="middle" className="gauge-tick">
              100%
            </text>
          </svg>
          <div className="gauge-readout">
            <strong>
              {gauge.percent.toLocaleString('pt-BR', {
                minimumFractionDigits: 1,
                maximumFractionDigits: 2,
              })}
              %
            </strong>
            <span>ocupação média</span>
          </div>
        </div>

        <div className="gauge-notes">
          <div className="gauge-stat">
            <span>Capacidade ocupada</span>
            <strong>
              {gauge.percent.toLocaleString('pt-BR', {
                minimumFractionDigits: 1,
                maximumFractionDigits: 2,
              })}
              %
            </strong>
          </div>
          <div className="gauge-stat">
            <span>Capacidade disponível</span>
            <strong>
              {gauge.remainingPercent.toLocaleString('pt-BR', {
                minimumFractionDigits: 1,
                maximumFractionDigits: 2,
              })}
              %
            </strong>
          </div>
          <div className="gauge-stat">
            <span>Janela analisada</span>
            <strong>
              {gauge.days > 0
                ? `${gauge.days} ${gauge.days === 1 ? 'dia' : 'dias'} (${gauge.startDate} – ${gauge.endDate})`
                : `${gauge.startDate} – ${gauge.endDate}`}
            </strong>
          </div>
        </div>
      </div>
    </article>
  );
}

function renderVisual(section: VisualSection, index: number) {
  switch (section.kind) {
    case 'bars':
      return <HorizontalBarChart key={`${section.kind}-${index}`} section={section} />;
    case 'donut':
      return <DonutChart key={`${section.kind}-${index}`} section={section} />;
    case 'stacked':
      return <StackedBarChart key={`${section.kind}-${index}`} section={section} />;
    case 'room-map':
      return <RoomMapChart key={`${section.kind}-${index}`} section={section} />;
    case 'gauge':
      return <OccupancyGauge key={`${section.kind}-${index}`} section={section} />;
  }
}

export function ResultInsights({
  operationId,
  data,
}: {
  operationId?: string;
  data: unknown;
}) {
  const model = useMemo(() => buildResultInsights(operationId, data), [operationId, data]);
  if (!model) return null;

  return (
    <section className="result-insights" aria-label={model.title}>
      <div className="insights-header">
        <div className="insights-title">
          <BarChart3 size={18} />
          <div>
            <h3>{model.title}</h3>
            <p>{model.subtitle}</p>
          </div>
        </div>
      </div>

      {model.kpis.length > 0 && (
        <div className="insights-kpis" data-cols={model.kpis.length}>
          {model.kpis.map(kpi => (
            <div className={`kpi-card tone-${kpi.tone ?? 'neutral'}`} key={kpi.label}>
              <span>{kpi.label}</span>
              <strong>{kpi.value}</strong>
              {kpi.hint && <small>{kpi.hint}</small>}
            </div>
          ))}
        </div>
      )}

      <div className="insights-grid">
        {model.visuals.map((section, index) => renderVisual(section, index))}
      </div>
    </section>
  );
}
