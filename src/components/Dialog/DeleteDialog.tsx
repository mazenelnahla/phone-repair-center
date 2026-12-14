import React from "react";
import Dialog, {
  DialogTitle,
  DialogDescription,
} from "../ui/Dialog";
import Button from "../ui/Button";
import { BanIcon, AlertTriangle, Trash2 } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

interface DeleteDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  busy?: boolean;
}

const DeleteDialog: React.FC<DeleteDialogProps> = ({
  open, onClose, onConfirm, title, description, busy = false,
}) => {
  const { t } = useLanguage();
  const heading = title ?? t("deleteConfirmTitle");

  return (
    <Dialog
      open={open}
      ariaLabel={heading}
      onOpenChange={(next) => !next && !busy && onClose()}
    >
      <div className="text-center space-y-4 py-2">
        <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto border border-red-500/30">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>
            {description ?? t("deleteConfirmDesc")}
          </DialogDescription>
        </div>
        <div className="flex items-center justify-center gap-3 pt-3">
          <Button
            size="sm"
            disabled={busy}
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl border border-slate-700 transition-all flex items-center gap-2"
          >
            <BanIcon className="w-4 h-4" />
            {t("cancel")}
          </Button>
          <Button
            size="sm"
            disabled={busy}
            variant="destructive"
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-xl border border-red-500 transition-all flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            {t("delete")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
};

export default DeleteDialog;
