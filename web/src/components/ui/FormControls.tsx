import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

const fieldBase =
  "border border-border rounded-lg px-2.5 py-[7px] outline-none text-sm focus:border-accent transition";

export function FormInput(
  props: InputHTMLAttributes<HTMLInputElement> & { className?: string },
) {
  const { className = "", ...rest } = props;
  return <input className={`${fieldBase} ${className}`} {...rest} />;
}

export function FormSelect(
  props: SelectHTMLAttributes<HTMLSelectElement> & { className?: string },
) {
  const { className = "", ...rest } = props;
  return (
    <select className={`${fieldBase} bg-white ${className}`} {...rest} />
  );
}

export function FormTextarea(
  props: TextareaHTMLAttributes<HTMLTextAreaElement> & { className?: string },
) {
  const { className = "", ...rest } = props;
  return <textarea className={`${fieldBase} ${className}`} {...rest} />;
}

export function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="font-medium text-sm">
      {children}
      {hint && (
        <span className="text-gray-400 font-normal ml-1">— {hint}</span>
      )}
    </label>
  );
}
