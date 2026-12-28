import { REPORT_PERIODS } from '../../utils/report';
import { periodBody, periodDates } from './reportScreen';

/** Regras puras das telas de dashboard. */

export const MAX_BLOCKS = 12;

export const BLOCK_WIDTHS = [
  { value: 'FULL', label: 'Full width', icon: 'width_full' },
  { value: 'HALF', label: 'Half width', icon: 'width_normal' },
  { value: 'THIRD', label: 'One third', icon: 'width_wide' },
];

export const PERIOD_CHOICES = [
  { value: 'OWN', label: "Each report's period" },
  ...REPORT_PERIODS,
  { value: 'CUSTOM', label: 'Custom dates' },
];

/** `{ from, to }` que vale para todos os blocos, ou `null` (cada um com o padrão do próprio relatório). */
export function periodOverride(choice, custom, today) {
  if (!choice || choice === 'OWN') return null;
  return periodBody(choice === 'CUSTOM' ? custom : periodDates(choice, today));
}

/** A que abre na aba: a padrão da pessoa; sem padrão, a primeira dela e, por último, a primeira compartilhada. */
export function initialDashboard(list) {
  const all = [...(list?.mine ?? []), ...(list?.shared ?? [])];
  return all.find((item) => item.isDefault) ?? all[0] ?? null;
}

/** Opções do seletor: as da pessoa primeiro; a padrão e o dono das outras aparecem no rótulo. */
export function dashboardOptions(list) {
  const label = (item, shared) =>
    [item.name, shared && item.ownerName ? `by ${item.ownerName}` : '', item.isDefault ? 'default' : '']
      .filter(Boolean)
      .join(' · ');
  return [
    ...(list?.mine ?? []).map((item) => ({ value: item.id, label: label(item, false) })),
    ...(list?.shared ?? []).map((item) => ({ value: item.id, label: label(item, true) })),
  ];
}

/** Opções de relatório para um bloco novo: salvos da pessoa, compartilhados e padrão. */
export function reportOptions(saved) {
  return [
    ...(saved?.mine ?? []).map((report) => ({ value: `id:${report.id}`, label: report.name, report })),
    ...(saved?.shared ?? []).map((report) => ({
      value: `id:${report.id}`,
      label: `${report.name} · by ${report.ownerName}`,
      report,
    })),
    ...(saved?.standard ?? []).map((report) => ({
      value: `key:${report.key}`,
      label: `${report.name} · standard`,
      report,
    })),
  ];
}

/** Bloco novo, já com o relatório escolhido. `key` é só da tela (mantém o estado do bloco quando a ordem muda). */
export function newBlock(report, key) {
  return {
    key,
    reportId: report.id ?? null,
    reportKey: report.id ? null : report.key,
    width: 'FULL',
    status: 'OK',
    report,
  };
}

/** Corpo de gravação da API, a partir da dashboard na tela. */
export function dashboardBody(dashboard, changes = {}) {
  const merged = { ...dashboard, ...changes };
  return {
    name: merged.name,
    blocks: merged.blocks.map(({ reportId, reportKey, width }) => ({ reportId, reportKey, width })),
    visibility: merged.visibility,
    sharedWith: merged.sharedWith ?? [],
  };
}

/** A lista com o item de `index` deslocado `step` posições (sem sair dela). */
export function moveItem(items, index, step) {
  const target = index + step;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}
