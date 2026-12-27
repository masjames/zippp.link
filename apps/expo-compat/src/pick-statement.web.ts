import { STATEMENT_MAX_BYTES } from "./statement-types";

export function pickStatement(): Promise<{ filename: string; base64: string } | null> {
  return new Promise((resolve, reject) => {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".csv,.xlsx";
    picker.hidden = true;
    picker.addEventListener("cancel", () => { picker.remove(); resolve(null); }, { once: true });
    picker.addEventListener("change", () => {
      const file = picker.files?.[0];
      picker.remove();
      if (!file) { resolve(null); return; }
      if (file.size <= 0 || file.size > STATEMENT_MAX_BYTES || !/\.(csv|xlsx)$/i.test(file.name)) {
        reject(new Error("STATEMENT_FORMAT"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("STATEMENT_READ"));
      reader.onload = () => resolve({ filename: file.name, base64: String(reader.result).split(",")[1] });
      reader.readAsDataURL(file);
    }, { once: true });
    document.body.append(picker);
    picker.click();
  });
}
