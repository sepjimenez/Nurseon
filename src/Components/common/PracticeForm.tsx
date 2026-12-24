import { Button } from '../ui/Button';
import { Field, Input, Select } from '../ui/Fields';
import type { FormEvent } from 'react';

interface Props {
  topic: string;
  setTopic: (topic: string) => void;
  placeholder: string;
  label: string;
  options: readonly (string | number)[];
  value: string | number;
  onSelect: (value: string) => void;
  disabled: boolean;
  action: string;
  onSubmit: (event: FormEvent) => void;
}

export function PracticeForm({
  topic,
  setTopic,
  placeholder,
  label,
  options,
  value,
  onSelect,
  disabled,
  action,
  onSubmit,
}: Props) {
  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <Field label="Topic">
        <Input
          required
          disabled={disabled}
          placeholder={placeholder}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
      </Field>
      <Field label={label}>
        <Select disabled={disabled} value={value} onChange={(e) => onSelect(e.target.value)}>
          {options.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </Field>
      <Button className="min-h-11" tone="accent" type="submit" disabled={disabled || !topic.trim()}>
        {action}
      </Button>
    </form>
  );
}
