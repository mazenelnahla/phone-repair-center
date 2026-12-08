const API_URL = '/api';

export type SessionRecord = {
  id: number;
  startTime: string;
  customerName: string;
  customerPhone: string;
  stationType: string;
  stationName: string;
  gameType: string;
  sessionNotes: string;
  hourlyRate: string;
  endTime: string;
  archivedAt?: string | null;
  paidPiastres?: number | null;
  staffMember: string;
  notes: string;
  // Legacy aliases
  Date_in?: string;
  CustomerName?: string;
  CustomerPhoneNumber?: string;
  Device_Type?: string;
  VendorName?: string;
  ModelName?: string;
  issue?: string;
  MaintinancePrice?: string;
  Date_out?: string;
  DoneBy?: string;
  Notes?: string;
};

export type DataRecord = SessionRecord;

let cache: any = null;

export async function load<T = SessionRecord[]>(fallback: T = [] as unknown as T): Promise<T> {
  try {
    const res = await fetch(`${API_URL}/sessions`);
    if (!res.ok) throw new Error("Could not load repair tickets");
    const sessions = await res.json();
    cache = sessions;
    return sessions as T;
  } catch (err) {
    console.warn("[storage.load] API fetch failed:", err);
    return fallback;
  }
}

export async function createRecord(record: Omit<SessionRecord, 'id'>): Promise<SessionRecord> {
  try {
    const res = await fetch(`${API_URL}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    if (!res.ok) throw new Error("Could not create the repair ticket");
    const newSession = await res.json();
    cache = null;
    return newSession;
  } catch (err) {
    console.error("[storage.createRecord] Failed:", err);
    throw err;
  }
}

export function isOpenRepair(record: SessionRecord): boolean {
  return !(record.endTime || record.Date_out)?.trim();
}

export function isActiveRepair(record: SessionRecord): boolean {
  return isOpenRepair(record) && !record.archivedAt;
}

export async function setRepairArchived(id: number, archived: boolean): Promise<SessionRecord> {
  const response = await fetch(`${API_URL}/sessions/${id}/archive`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ archived }),
  });
  if (!response.ok) throw new Error("Could not update repair archive status");
  cache = null;
  return response.json();
}

export async function saveRepairPayment(id: number, paidPiastres: number): Promise<SessionRecord> {
  const response = await fetch(`${API_URL}/sessions/${id}/payment`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paidPiastres }),
  });
  if (!response.ok) throw new Error("Could not save amount paid");
  cache = null;
  return response.json();
}

export async function completePickup(id: number, labor: number, repairService: string, repairComment: string): Promise<void> {
  const response = await fetch(`${API_URL}/sessions/${id}/pickup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ labor, repairService, repairComment }),
  });
  if (!response.ok) throw new Error("Could not complete pickup");
  cache = null;
}

export async function savePickupDraft(id: number, labor: number, repairService: string, repairComment: string): Promise<SessionRecord> {
  const response = await fetch(`${API_URL}/sessions/${id}/pickup/draft`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ labor, repairService, repairComment }),
  });
  const draft = await readPartsResponse(response);
  cache = null;
  return draft;
}

export async function updateRecord(id: number, data: Partial<SessionRecord>): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/sessions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    cache = null;
    return res.ok;
  } catch (err) {
    console.error("[storage.updateRecord] Failed:", err);
    throw err;
  }
}

export async function deleteRecord(id: number): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/sessions/${id}`, { method: 'DELETE' });
    cache = null;
    return res.ok;
  } catch (err) {
    console.error("[storage.deleteRecord] Failed:", err);
    throw err;
  }
}

export type MenuItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
};

export type SessionOrder = {
  id: number;
  recordId: number;
  itemName: string;
  menuItemId: number | null;
  quantity: number;
  price: number;
  createdAt: string;
};

export type DailyReset = {
  id: number;
  resetAt: string;
  totalProfit: number;
  sessionCount: number;
  resetBy: string;
};

export type MaintenanceLog = {
  id: number;
  deviceName: string;
  cost: number;
  description?: string;
  status: 'Under Maintenance' | 'Repaired / Fixed';
  createdAt: string;
};

export async function fetchMenuItems(): Promise<MenuItem[]> {
  try {
    const res = await fetch(`${API_URL}/menu`);
    if (!res.ok) return [];
    return await res.json();
  } catch (err) {
    console.error("[storage.fetchMenuItems] Failed:", err);
    return [];
  }
}

export async function createMenuItem(data: { name: string; category?: string; price: number; stock: number }): Promise<MenuItem> {
  const res = await fetch(`${API_URL}/menu`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return readPartsResponse(res);
}

export async function updateMenuItem(id: number, data: { name: string; category?: string; price: number }): Promise<boolean> {
  const res = await fetch(`${API_URL}/menu/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.ok;
}

export async function deleteMenuItem(id: number): Promise<boolean> {
  const res = await fetch(`${API_URL}/menu/${id}`, { method: 'DELETE' });
  return res.ok;
}

export async function fetchSessionOrders(recordId: number): Promise<SessionOrder[]> {
  try {
    const res = await fetch(`${API_URL}/orders/${recordId}`);
    if (!res.ok) {
      console.error("[storage.fetchSessionOrders] Error status:", res.status);
      throw new Error("Could not load parts");
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("[storage.fetchSessionOrders] Failed:", err);
    throw err;
  }
}

async function readPartsResponse(res: Response) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not save parts.");
  return data;
}

export async function addSessionOrder(data: { recordId: number; menuItemId: number; quantity: number }): Promise<SessionOrder> {
  const res = await fetch(`${API_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return readPartsResponse(res);
}

export async function updateSessionOrderQuantity(id: number, quantity: number, expectedQuantity: number): Promise<void> {
  const res = await fetch(`${API_URL}/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity, expectedQuantity }),
  });
  await readPartsResponse(res);
}

export async function fetchDailyResets(): Promise<DailyReset[]> {
  try {
    const res = await fetch(`${API_URL}/resets`);
    return await res.json();
  } catch (err) {
    console.error("[storage.fetchDailyResets] Failed:", err);
    return [];
  }
}

export async function createDailyReset(data: { totalProfit: number; sessionCount: number; resetBy: string }): Promise<DailyReset> {
  const res = await fetch(`${API_URL}/resets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return await res.json();
}

export async function fetchMaintenanceLogs(): Promise<MaintenanceLog[]> {
  try {
    const res = await fetch(`${API_URL}/maintenance`);
    return await res.json();
  } catch (err) {
    console.error("[storage.fetchMaintenanceLogs] Failed:", err);
    return [];
  }
}

export async function createMaintenanceLog(data: {
  deviceName: string;
  cost: number;
  description?: string;
  status?: string;
}): Promise<MaintenanceLog> {
  const res = await fetch(`${API_URL}/maintenance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return await res.json();
}

export async function updateMaintenanceLog(
  id: number,
  data: { deviceName: string; cost: number; description?: string; status: string }
): Promise<boolean> {
  const res = await fetch(`${API_URL}/maintenance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.ok;
}

export async function deleteMaintenanceLog(id: number): Promise<boolean> {
  const res = await fetch(`${API_URL}/maintenance/${id}`, { method: 'DELETE' });
  return res.ok;
}

export async function resetDatabase(techPassword: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_URL}/admin/reset-database`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ techPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || "Failed to reset database" };
    }
    cache = null;
    return { success: true };
  } catch (err: any) {
    console.error("[storage.resetDatabase] Failed:", err);
    return { success: false, error: err.message || "Network error while resetting database" };
  }
}

