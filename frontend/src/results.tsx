import { DoorOpen } from 'lucide-react';
import { ResultInsights } from './charts';
const labels: Record<string, string> = {
  id: 'ID', num_id: 'Quarto', user_id: 'Reserva', quarto_id: 'Quarto', reserva_id: 'Reserva',
  hospede_id: 'Hóspede', tipo_quarto: 'Categoria', preco_diaria: 'Diária', data_man: 'Próxima manutenção',
  lim_hospedes: 'Capacidade', nro_camas: 'Camas', com_varanda: 'Varanda', com_piscina: 'Piscina',
  data_hora_pag: 'Data do pagamento', conta_reserva_id: 'Reserva', valor: 'Valor', forma: 'Forma', tipo: 'Tipo',
  check_in: 'Entrada', check_out: 'Saída', total: 'Saldo total', valor_quarto: 'Diárias',
  valor_saldo_devedor: 'Consumos, multas e pagamentos', saldo_devedor: 'Saldo devedor',
  total_reservas: 'Reservas', quantidade_consumida: 'Quantidade consumida', valor_total: 'Valor total',
  data_inicio: 'Início', data_fim: 'Fim', taxa_ocupacao_percentual: 'Taxa de ocupação',
  nova_data_manutencao: 'Próxima manutenção', limite_dias_uso: 'Limite de dias de uso',
  data_referencia: 'Data de referência', novo_status: 'Novo status', detail: 'Mensagem', message: 'Mensagem',
  valor_total_diárias: 'Total das diárias', itens_consumidos: 'Consumos', total_pago: 'Total pago',
};
const label = (key: string) => labels[key.toLowerCase()] ?? key.replaceAll('_', ' ');
function display(value: unknown, key = ''): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  const normalized = key.toLowerCase();
  if (/^(valor|total_pago|preco_diaria|saldo_devedor|itens_consumidos|total$)/.test(normalized) && Number.isFinite(Number(value))) return Number(value).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
  if (normalized === 'taxa_ocupacao_percentual') return `${Number(value).toLocaleString('pt-BR')}%`;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split('-').reverse().join('/');
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}
export function Result({ data, operationId }: { data: unknown; operationId?: string }) {
  if (Array.isArray(data)) {
    if (!data.length) return <div className="empty"><DoorOpen size={28}/><h3>Nenhum registro encontrado.</h3><p>A API não retornou resultados para os parâmetros enviados.</p></div>;
    const columns = Array.from(new Set(data.flatMap(row => typeof row === 'object' && row !== null ? Object.keys(row) : ['resultado'])));
    return (
      <>
        <ResultInsights operationId={operationId} data={data} />
        <div className="api-table"><table><thead><tr>{columns.map(column => <th key={column}>{label(column)}</th>)}</tr></thead><tbody>{data.map((row, index) => <tr key={index}>{columns.map(column => <td key={column}>{display(typeof row === 'object' && row !== null ? row[column] : row, column)}</td>)}</tr>)}</tbody></table><div className="table-footer">{data.length} {data.length === 1 ? 'registro retornado' : 'registros retornados'} pela API</div></div>
      </>
    );
  }
  if (typeof data === 'object' && data !== null) {
    return (
      <>
        <ResultInsights operationId={operationId} data={data} />
        <dl className="api-summary">{Object.entries(data).map(([key, value]) => <div key={key}><dt>{label(key)}</dt><dd>{display(value, key)}</dd></div>)}</dl>
      </>
    );
  }
  return <p className="api-message">{display(data)}</p>;
}
