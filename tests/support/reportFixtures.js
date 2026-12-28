// Dados de exemplo das stories e dos testes dos componentes de relatório (formato de `tarefas/87-94-contrato-api.md`).
const field = (key, label, type, extra = {}) => ({
  key,
  label,
  type,
  groupable: true,
  filterable: true,
  aggregations: [],
  options: [],
  unit: null,
  ...extra,
});

export const catalog = {
  maxRows: 5000,
  canPublish: false,
  subjects: [
    {
      key: 'services',
      label: 'Services',
      periodField: 'registrationDate',
      fields: [
        field('status', 'Status', 'ENUM', {
          options: [
            { value: 'OPEN', label: 'Open' },
            { value: 'DONE', label: 'Done' },
            { value: 'CANCELLED', label: 'Cancelled' },
          ],
        }),
        field('department', 'Department', 'TEXT'),
        field('registrationDate', 'Registration date', 'DATE'),
        field('late', 'Late', 'BOOLEAN'),
        field('workedHours', 'Worked hours', 'NUMBER', {
          groupable: false,
          aggregations: ['SUM', 'AVG', 'MIN', 'MAX'],
          unit: 'HOURS',
        }),
      ],
    },
    { key: 'tasks', label: 'Tasks', periodField: 'createdAt', fields: [field('title', 'Title', 'TEXT')] },
  ],
};

export const definition = {
  subject: 'services',
  groupBy: [{ field: 'registrationDate', granularity: 'MONTH' }, { field: 'late' }],
  values: [{ aggregation: 'COUNT', field: null }],
  columns: [],
  filters: [{ field: 'status', operator: 'NE', values: ['CANCELLED'], askOnRun: false }],
  sort: [{ key: 'registrationDate', direction: 'ASC' }],
  output: 'BAR',
  defaultPeriod: 'LAST_3_MONTHS',
};

const column = (key, label, type, role, extra = {}) => ({
  key,
  label,
  type,
  role,
  granularity: null,
  unit: null,
  ...extra,
});

export const result = {
  columns: [
    column('registrationDate', 'Registration date', 'DATE', 'GROUP', { granularity: 'MONTH' }),
    column('late', 'Late', 'BOOLEAN', 'GROUP'),
    column('COUNT', 'Count', 'NUMBER', 'VALUE'),
  ],
  rows: [
    ['2026-07', false, 31],
    ['2026-07', true, 6],
    ['2026-08', false, 38],
    ['2026-08', true, 9],
    ['2026-09', false, 35],
  ],
  truncated: false,
};

export const numberResult = {
  columns: [column('SUM:workedHours', 'Sum of Worked hours', 'NUMBER', 'VALUE', { unit: 'HOURS' })],
  rows: [[1284.5]],
  truncated: false,
};

export const listResult = {
  columns: [
    column('department', 'Department', 'TEXT', 'DETAIL'),
    column('status', 'Status', 'ENUM', 'DETAIL'),
    column('registrationDate', 'Registration date', 'DATE', 'DETAIL'),
  ],
  rows: Array.from({ length: 120 }, (_, index) => [
    ['Support', 'Sales', 'Billing'][index % 3],
    index % 4 ? 'DONE' : 'OPEN',
    `2026-09-${String((index % 28) + 1).padStart(2, '0')}`,
  ]),
  truncated: true,
};
