"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateSettings } from "@/features/settings/actions";

type SettingsFormProps = {
  name: string;
  email: string;
  timezone: string;
  timeZones: readonly string[];
  weekStartsOn: 0 | 1;
};

export function SettingsForm({
  name,
  email,
  timezone,
  timeZones,
  weekStartsOn,
}: SettingsFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name") ?? ""),
      timezone: String(form.get("timezone") ?? ""),
      weekStartsOn: form.get("weekStartsOn") === "0" ? 0 : 1,
    };
    startTransition(async () => {
      const result = await updateSettings(input);
      if (result.ok) {
        setErrors({});
        toast.success("Settings saved");
      } else {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-md flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={name}
          autoComplete="name"
          aria-invalid={errors.name ? true : undefined}
        />
        {errors.name && <p className="text-destructive text-sm">{errors.name}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={email} readOnly disabled />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="timezone">Time zone</Label>
        <NativeSelect id="timezone" name="timezone" defaultValue={timezone}>
          {timeZones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll("_", " ")}
            </option>
          ))}
        </NativeSelect>
        <p className="text-muted-foreground text-sm">
          Decides when each day starts and ends for your habits.
        </p>
        {errors.timezone && <p className="text-destructive text-sm">{errors.timezone}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="weekStartsOn">Week starts on</Label>
        <NativeSelect id="weekStartsOn" name="weekStartsOn" defaultValue={String(weekStartsOn)}>
          <option value="1">Monday</option>
          <option value="0">Sunday</option>
        </NativeSelect>
      </div>

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
