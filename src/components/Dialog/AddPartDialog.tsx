import { type FormEvent, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { createMenuItem } from "../../DataHandle/storage";
import Button from "../ui/Button";
import Dialog, { DialogHeader, DialogTitle } from "../ui/Dialog";
import Field from "../ui/Field";
import Label from "../ui/Label";

interface AddPartDialogProps {
  onAdded: () => void;
  onClose: () => void;
}

export default function AddPartDialog({ onAdded, onClose }: AddPartDialogProps) {
  const { isRtl, t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const title = isRtl ? "إضافة قطعة" : "Add Part";

  async function handleAddPart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      await createMenuItem({
        name: String(data.get("name")).trim(),
        category: String(data.get("category")),
        price: Number(data.get("price")),
        stock: Number(data.get("stock")),
      });
      onAdded();
    } catch (err) {
      setError(isRtl ? "تعذر إضافة القطعة." : err instanceof Error ? err.message : "Could not add this part.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open ariaLabel={title} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleAddPart} className="space-y-4">
        <fieldset disabled={saving} className="grid gap-4">
          <Field id="part-name" name="name" label={isRtl ? "اسم القطعة" : "Part name"}
            autoFocus required pattern=".*\S.*" />
          <div className="grid gap-1">
            <Label htmlFor="part-category">{isRtl ? "الفئة" : "Category"}</Label>
            <select id="part-category" name="category"
              className="h-10 w-full rounded-xl border app-shell-divider bg-[var(--shell-workspace)] px-3">
              <option value="Part">{isRtl ? "قطعة غيار" : "Part"}</option>
              <option value="Accessory">{isRtl ? "إكسسوار" : "Accessory"}</option>
              <option value="Other">{isRtl ? "أخرى" : "Other"}</option>
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="part-price" name="price" label={isRtl ? "السعر (جنيه)" : "Price (EGP)"}
              type="number" min="0" step="any" required />
            <Field id="part-stock" name="stock" label={isRtl ? "المخزون الأولي" : "Starting stock"}
              type="number" min="0" step="1" required />
          </div>
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-400 light:text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>{t("cancel")}</Button>
          <Button type="submit" disabled={saving}>{isRtl ? "حفظ القطعة" : "Save Part"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
