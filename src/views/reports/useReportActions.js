import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { useModal } from '../../composables/modal';
import { useToast } from '../../composables/toast';

/** Clonar e excluir um relatório: as mesmas confirmações e avisos na lista e na tela do relatório. */
export function useReportActions(service) {
  const toast = useToast();
  const modal = useModal();

  /** Devolve a cópia, ou `null` se não deu (com o aviso já mostrado). */
  async function cloneReport(report) {
    try {
      const copy = await service.clone(report);
      toast.success(`"${copy.name}" is in your reports.`, 'Report cloned');
      return copy;
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not clone the report. Try again.'), 'Not cloned');
      return null;
    }
  }

  /** Pede confirmação; `done` roda só depois de excluído. */
  function deleteReport(report, done) {
    modal.onDelete({
      title: 'Delete report',
      message: `Delete "${report.name}"? Whoever it is shared with loses it too.`,
      confirmButtonLabel: 'Delete',
      cancelButtonLabel: 'Keep',
      onConfirm: async () => {
        try {
          await service.deleteReport(report.id);
        } catch (error) {
          toast.error(apiErrorMessage(error, 'Could not delete the report. Try again.'), 'Not deleted');
          return;
        }
        toast.success(`"${report.name}" was deleted.`, 'Report deleted');
        await done();
      },
    });
  }

  return { cloneReport, deleteReport };
}
