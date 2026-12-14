export const AVATAR_COLORS = [
  { id: "blue", label: "Blue", bgClass: "bg-blue-600" },
  { id: "purple", label: "Purple", bgClass: "bg-purple-600" },
  { id: "amber", label: "Amber", bgClass: "bg-amber-600" },
  { id: "rose", label: "Rose", bgClass: "bg-rose-600" },
  { id: "indigo", label: "Indigo", bgClass: "bg-indigo-600" },
  { id: "teal", label: "Teal", bgClass: "bg-teal-600" },
];

export function getSavedAvatarColor() {
  const color = localStorage.getItem("avatarColor");
  return color && color !== "emerald" ? color : AVATAR_COLORS[0].id;
}

export function getAvatarColorClass(color: string) {
  if (color === "cyan") return "bg-cyan-600";
  return AVATAR_COLORS.find((option) => option.id === color)?.bgClass ?? AVATAR_COLORS[0].bgClass;
}
