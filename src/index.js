import './styles/index.scss';
import * as yup from 'yup';
import Core from './Core';
import crudRoute from './router/createCrudRoute';
import checkPermissions from './router/checkPermissions';
import { publicRoutes, publicRoutesRedirected } from './router/publicRoutes';
import notFoundRoute from './router/notFoundRoute';
import settingsRoute from './router/settingsRoute';
import reportRoutes from './router/reportRoutes';
import { FILTER_TYPE, resetFilterForm } from './utils/Filter';
import Filter from './utils/Filter';
import { currencyFormatter } from './utils/currencyFormatter';
import { documentFormatter } from './utils/documentFormatter';
import {
  dateFormatter,
  timeFormatter,
  parseApiDate,
  formatShortDate,
  formatLongDate,
  formatDateRange,
  formatDateTime,
  formatWeekdayDate,
  formatDateParts,
  formatRelativeDay,
  formatTimeAgo,
  toIsoDate,
  toIsoDateTime,
  formatMinutes,
  formatSeconds,
  formatElapsed,
  formatClock,
  toIsoDuration,
} from './utils/dateTimeFormatter';
import { formatFileSize, saveFile } from './utils/fileHelper';
import { apiErrorMessage } from './utils/apiErrorMessage';
import { isValidCPF, isValidCNPJ, isValidDocument } from './utils/documentValidator';
import { HEX_COLOR, normalizeHexColor, contrastTextColor } from './utils/color';
import './utils/yupExtensions';
import {
  REPORT_COUNT,
  REPORT_MAX_SERIES,
  REPORT_MAX_HAVING,
  REPORT_OUTPUTS,
  REPORT_PERIODS,
  createReportDefinition,
  validateReportDefinition,
  resolveReportPeriod,
  reportSubject,
  reportField,
  reportOperators,
  reportValueKey,
  reportColumns,
  reportHavingField,
  reportHavingOperators,
  formatReportValue,
  buildReportChart,
  buildReportPie,
  describeReportFilters,
  describeReportHaving,
  reportPeriodText,
  buildReportTable,
} from './utils/report';
import ApiService from './services/ApiService';
import CrudService from './services/CrudService';
import AuthService from './services/AuthService';
import NotificationService from './services/NotificationService';
import ReportService from './services/ReportService';
import DashboardService from './services/DashboardService';
import { NOTIFICATION_CATEGORIES, unreadBadge } from './composables/notifications';
import { scopeErrors } from './composables/validation';
import { isDepartmentManager, ALL_DEPARTMENTS_ROLE, hasProduct, withProduct } from './composables/permission';
import composables from './composables';

const {
  useForm,
  useValidation,
  useTheme,
  useModal,
  useToast,
  useTable,
  useAppInfo,
  usePermission,
  useEventStream,
  useNotifications,
} = composables;

export {
  Core,
  crudRoute,
  checkPermissions,
  isDepartmentManager,
  ALL_DEPARTMENTS_ROLE,
  hasProduct,
  withProduct,
  publicRoutes,
  publicRoutesRedirected,
  notFoundRoute,
  settingsRoute,
  reportRoutes,
  FILTER_TYPE,
  Filter,
  resetFilterForm,
  currencyFormatter,
  documentFormatter,
  formatFileSize,
  saveFile,
  apiErrorMessage,
  dateFormatter,
  timeFormatter,
  parseApiDate,
  formatShortDate,
  formatLongDate,
  formatDateRange,
  formatDateTime,
  formatWeekdayDate,
  formatDateParts,
  formatRelativeDay,
  formatTimeAgo,
  toIsoDate,
  toIsoDateTime,
  formatMinutes,
  formatSeconds,
  formatElapsed,
  formatClock,
  toIsoDuration,
  REPORT_COUNT,
  REPORT_MAX_SERIES,
  REPORT_MAX_HAVING,
  REPORT_OUTPUTS,
  REPORT_PERIODS,
  createReportDefinition,
  validateReportDefinition,
  resolveReportPeriod,
  reportSubject,
  reportField,
  reportOperators,
  reportValueKey,
  reportColumns,
  reportHavingField,
  reportHavingOperators,
  formatReportValue,
  buildReportChart,
  buildReportPie,
  describeReportFilters,
  describeReportHaving,
  reportPeriodText,
  buildReportTable,
  isValidCPF,
  isValidCNPJ,
  isValidDocument,
  HEX_COLOR,
  normalizeHexColor,
  contrastTextColor,
  ApiService,
  CrudService,
  AuthService,
  NotificationService,
  ReportService,
  DashboardService,
  NOTIFICATION_CATEGORIES,
  unreadBadge,
  yup,
  useForm,
  useValidation,
  scopeErrors,
  useTheme,
  useModal,
  useToast,
  useTable,
  useAppInfo,
  usePermission,
  useEventStream,
  useNotifications,
};
