export async function loadPhoneBrands(): Promise<string[]> {
  const response = await fetch("/api/phone-brands");
  if (!response.ok) throw new Error("Could not load phone brands");
  return response.json();
}

export async function addPhoneBrand(name: string): Promise<string | null> {
  const response = await fetch("/api/phone-brands", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (response.status === 409) return null;
  if (!response.ok) throw new Error("Could not save phone brand");
  const { name: savedName } = await response.json();
  return savedName;
}

export async function removePhoneBrand(name: string): Promise<boolean> {
  const response = await fetch(`/api/phone-brands/${encodeURIComponent(name)}`, { method: "DELETE" });
  if (response.status === 409) return false;
  if (!response.ok) throw new Error("Could not remove phone vendor");
  return true;
}
