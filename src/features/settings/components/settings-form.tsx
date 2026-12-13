"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateSettings } from "@/features/settings/actions";
import { ModePicker } from "@/features/appearance/mode-picker";
import { PalettePicker } from "@/features/appearance/palette-picker";

type SettingsFormProps = {
  name: string;
  email: string;
  timezone: string;
  timeZones: readonly string[];
  weekStartsOn: 0 | 1;
};

/** One group of settings on a soft card. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-card flex flex-col gap-5 rounded-2xl p-5 sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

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
    <div className="flex max-w-2xl flex-col gap-4">
      <Group title="Appearance">
        <ModePicker className="max-w-xs" />
        <PalettePicker />
      </Group>

      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Group title="Profile">
          <div className="flex flex-col gap-2">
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
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={email} readOnly disabled />
          </div>
        </Group>

        <Group title="Days and weeks">
          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <div className="flex flex-col gap-2">
              <Label htmlFor="timezone">Time zone</Label>
              <NativeSelect id="timezone" name="timezone" defaultValue={timezone}>
                {timeZones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replaceAll("_", " ")}
                  </option>
                ))}
              </NativeSelect>
              {errors.timezone && <p className="text-destructive text-sm">{errors.timezone}</p>}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="weekStartsOn">Week starts on</Label>
              <NativeSelect
                id="weekStartsOn"
                name="weekStartsOn"
                defaultValue={String(weekStartsOn)}
              >
                <option value="1">Monday</option>
                <option value="0">Sunday</option>
              </NativeSelect>
            </div>
          </div>
        </Group>

        <Button type="submit" size="lg" disabled={pending} className="self-start">
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
