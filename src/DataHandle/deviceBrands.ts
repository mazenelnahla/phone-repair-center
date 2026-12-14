const brandUrl = "/api/device-brands";

export async function loadDeviceBrands(): Promise<string[]> {
  const response = await fetch(brandUrl);
  if (!response.ok) throw new Error("Could not load device brands");
  return response.json();
}

export async function addDeviceBrand(name: string): Promise<string | null> {
  const response = await fetch(brandUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (response.status === 409) return null;
  if (!response.ok) throw new Error("Could not save device brand");
  const { name: savedName } = await response.json();
  return savedName;
}

export async function removeDeviceBrand(name: string): Promise<void> {
  const response = await fetch(`${brandUrl}/${encodeURIComponent(name)}`, { method: "DELETE" });
  if (!response.ok) throw new Error("Could not remove device brand");
}
