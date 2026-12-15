import { forwardRef, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";

const fieldBase = [
  "w-full rounded-md border border-input bg-card text-foreground shadow-xs",
  "transition-[border-color,box-shadow] duration-fast ease-out",
  "placeholder:text-muted-foreground",
  "hover:border-plum-300 dark:hover:border-plum-700",
  "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15",
  "aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/15",
  "disabled:cursor-not-allowed disabled:opacity-60",
].join(" ");

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, type = "text", ...props }, ref) {
  return <input ref={ref} type={type} className={cn(fieldBase, "h-11 px-3.5 text-[0.95rem]", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={cn(fieldBase, "min-h-[96px] resize-y px-3.5 py-2.5 text-[0.95rem] leading-relaxed", className)} {...props} />;
});

/** Mot de passe avec bouton afficher / masquer accessible. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, "type">>(function PasswordInput({ className, ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input ref={ref} type={visible ? "text" : "password"} className={cn("pr-12", className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={visible}
        className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? <EyeOff aria-hidden className="h-4 w-4" /> : <Eye aria-hidden className="h-4 w-4" />}
      </button>
    </div>
  );
});
