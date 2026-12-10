import React, { useId, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import Button from "../ui/Button";
import Dialog, { DialogHeader, DialogTitle } from "../ui/Dialog";

interface RepairCommentDialogProps {
  comment: string;
  onSave: (comment: string) => Promise<void>;
  onClose: () => void;
}

export default function RepairCommentDialog({ comment, onSave, onClose }: RepairCommentDialogProps) {
  const { t } = useLanguage();
  const inputId = useId();
  const [draft, setDraft] = useState(comment);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setSaveFailed(false);
    try {
      await onSave(draft.trim());
      onClose();
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()} ariaLabel={t("repairComment")}>
      <DialogHeader>
        <DialogTitle>{t("repairComment")}</DialogTitle>
      </DialogHeader>
      <form className="space-y-3" onSubmit={save}>
        <label htmlFor={inputId} className="sr-only">{t("repairComment")}</label>
        <textarea
          id={inputId}
          autoFocus
          rows={4}
          value={draft}
          disabled={saving}
          onChange={(event) => setDraft(event.target.value)}
          className="w-full rounded-lg border app-shell-divider bg-[var(--shell-workspace)] p-2 text-sm"
        />
        {saveFailed && <p role="alert" className="text-sm text-red-400 light:text-red-700">{t("repairCommentSaveError")}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>{t("cancel")}</Button>
          <Button type="submit" disabled={saving}>{t("save")}</Button>
        </div>
      </form>
    </Dialog>
  );
}
