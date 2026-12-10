import { type FormEvent, useEffect, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { addSessionOrder, isActiveRepair, load, type DataRecord, type CatalogPart } from "../../DataHandle/storage";
import Button from "../ui/Button";
import Dialog, { DialogDescription, DialogHeader, DialogTitle } from "../ui/Dialog";

interface AssignPartDialogProps {
  part: CatalogPart;
  onAssigned: (ticketId: number) => void;
  onClose: () => void;
}

export default function AssignPartDialog({ part, onAssigned, onClose }: AssignPartDialogProps) {
  const { t } = useLanguage();
  const [tickets, setTickets] = useState<DataRecord[] | null>(null);
  const [ticketId, setTicketId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void load().then((records) => {
      if (active) setTickets(records.filter(isActiveRepair));
    });
    return () => { active = false; };
  }, []);

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !ticketId) return;

    const repairId = Number(ticketId);
    setSaving(true);
    setError("");
    try {
      await addSessionOrder({ recordId: repairId, menuItemId: part.id, quantity: 1 });
      onAssigned(repairId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("assignPartError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open ariaLabel={t("assignPart")} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogHeader>
        <DialogTitle>{t("assignPart")}</DialogTitle>
        <DialogDescription>{part.name}</DialogDescription>
      </DialogHeader>

      <form onSubmit={assign} className="space-y-4">
        {tickets?.length ? (
          <div className="space-y-2">
            <label htmlFor="part-repair-ticket" className="block text-sm font-semibold">{t("currentRepairTicket")}</label>
            <select
              id="part-repair-ticket"
              value={ticketId}
              onChange={(event) => setTicketId(event.target.value)}
              className="w-full rounded-lg border app-shell-divider bg-[var(--shell-workspace)] p-2 text-sm"
              disabled={saving}
              required
              autoFocus
            >
              <option value="">{t("selectCurrentRepair")}</option>
              {tickets.map((ticket) => (
                <option key={ticket.id} value={ticket.id}>
                  {[`#${ticket.id}`, ticket.customerName || ticket.CustomerName, ticket.stationName || ticket.VendorName]
                    .filter(Boolean).join(" · ")}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p role="status" className="text-sm text-[var(--shell-text-secondary)]">
            {t(tickets ? "noCurrentRepairs" : "loadingCurrentRepairs")}
          </p>
        )}
        {error && <p role="alert" className="text-sm text-red-400 light:text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>{t("cancel")}</Button>
          <Button type="submit" disabled={!ticketId || saving}>{t("assignPart")}</Button>
        </div>
      </form>
    </Dialog>
  );
}
