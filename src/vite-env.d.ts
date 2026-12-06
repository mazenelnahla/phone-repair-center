/// <reference types="vite/client" />

declare module "*.css" {
  const content: string;
  export default content;
}

interface Window {
  desktopAlerts?: {
    notify: (title: string, body: string) => void;
  };
}
