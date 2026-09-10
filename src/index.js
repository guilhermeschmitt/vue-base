import './styles/index.scss';
import * as yup from 'yup';
import { Core } from './Core';
import crudRoute from './router/createCrudRoute';
import checkPermissions from './router/checkPermissions';
import { FILTER_TYPE } from './utils/Filter';
import Filter from './utils/Filter';
import ApiService from './services/ApiService';
import CrudService from './services/CrudService';
import composables from './composables';

const { useForm, useValidation, useTheme, useModal, useToast, useTable, useAppInfo, usePermission } = composables;

export {
  Core,
  crudRoute,
  checkPermissions,
  FILTER_TYPE,
  Filter,
  ApiService,
  CrudService,
  yup,
  useForm,
  useValidation,
  useTheme,
  useModal,
  useToast,
  useTable,
  useAppInfo,
  usePermission,
};
