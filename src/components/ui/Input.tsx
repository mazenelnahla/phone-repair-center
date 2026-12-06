import React from "react";
export default function Input(
  props: React.InputHTMLAttributes<HTMLInputElement>,
) {
  const { className = "", ...rest } = props;
  return (
    <input
      className={`w-full rounded-xl bg-white/5 light:bg-white border border-white/10 light:border-slate-300 text-white light:text-slate-900 placeholder-slate-400 light:placeholder-slate-500 px-4 py-2 focus:outline-none focus:border-slate-500 transition-colors ${className}`}
      {...rest}
    />
  );
}
