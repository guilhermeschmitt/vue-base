import './styles/index.scss';
import * as yup from 'yup';
import Core  from './Core';
import crudRoute from './router/createCrudRoute';
import checkPermissions from './router/checkPermissions';
import { publicRoutes, publicRoutesRedirected } from './router/publicRoutes';
import notFoundRoute from './router/notFoundRoute';
import settingsRoute from './router/settingsRoute';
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
  formatRelativeDay,
  toIsoDate,
  toIsoDateTime,
  formatMinutes,
  formatSeconds,
  formatElapsed,
  formatClock,
  toIsoDuration,
} from './utils/dateTimeFormatter';
import { formatFileSize, saveFile } from './utils/fileHelper';
import { isValidCPF, isValidCNPJ, isValidDocument } from './utils/documentValidator';
import { HEX_COLOR, normalizeHexColor, contrastTextColor } from './utils/color';
import './utils/yupExtensions';
import ApiService from './services/ApiService';
import CrudService from './services/CrudService';
import AuthService from './services/AuthService';
import { scopeErrors } from './composables/validation';
import composables from './composables';

const { useForm, useValidation, useTheme, useModal, useToast, useTable, useAppInfo, usePermission, useEventStream } = composables;

export {
  Core,
  crudRoute,
  checkPermissions,
  publicRoutes,
  publicRoutesRedirected,
  notFoundRoute,
  settingsRoute,
  FILTER_TYPE,
  Filter,
  resetFilterForm,
  currencyFormatter,
  documentFormatter,
  formatFileSize,
  saveFile,
  dateFormatter,
  timeFormatter,
  parseApiDate,
  formatShortDate,
  formatLongDate,
  formatDateRange,
  formatDateTime,
  formatWeekdayDate,
  formatRelativeDay,
  toIsoDate,
  toIsoDateTime,
  formatMinutes,
  formatSeconds,
  formatElapsed,
  formatClock,
  toIsoDuration,
  isValidCPF,
  isValidCNPJ,
  isValidDocument,
  HEX_COLOR,
  normalizeHexColor,
  contrastTextColor,
  ApiService,
  CrudService,
  AuthService,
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
};
