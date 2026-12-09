"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateSettings } from "@/features/settings/actions";
import { ThemePicker } from "@/features/settings/components/theme-picker";

type SettingsFormProps = {
  name: string;
  email: string;
  timezone: string;
  timeZones: readonly string[];
  weekStartsOn: 0 | 1;
};

/** A titled band: what the settings are about on the left, the controls on the right. */
function Band({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-10 gap-y-4 py-7 first:pt-0 last:pb-0 lg:grid-cols-[18rem_minmax(0,32rem)]">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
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
    <div className="divide-y">
      <form onSubmit={submit} noValidate className="divide-y pb-7">
        <Band title="Profile" description="How you appear in the app.">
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
            <p className="text-muted-foreground text-sm">
              Used to sign in. It cannot be changed here.
            </p>
          </div>
        </Band>

        <Band
          title="Days and weeks"
          description="These decide when a day begins and ends for your habits, and how weeks are laid out."
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="timezone">Time zone</Label>
            <NativeSelect id="timezone" name="timezone" defaultValue={timezone}>
              {timeZones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replaceAll("_", " ")}
                </option>
              ))}
            </NativeSelect>
            <p className="text-muted-foreground text-sm">
              A habit is due, late or missed by this zone&apos;s clock.
            </p>
            {errors.timezone && <p className="text-destructive text-sm">{errors.timezone}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="weekStartsOn">Week starts on</Label>
            <NativeSelect
              id="weekStartsOn"
              name="weekStartsOn"
              defaultValue={String(weekStartsOn)}
              className="max-w-48"
            >
              <option value="1">Monday</option>
              <option value="0">Sunday</option>
            </NativeSelect>
            <p className="text-muted-foreground text-sm">
              Also where the week begins for &ldquo;times a week&rdquo; habits.
            </p>
          </div>
          <Button type="submit" size="lg" disabled={pending} className="self-start">
            {pending ? "Saving…" : "Save changes"}
          </Button>
        </Band>
      </form>

      <Band title="Appearance" description="Applies at once, and is remembered on this device.">
        <div className="flex flex-col gap-2">
          <span className="text-sm leading-none font-medium">Theme</span>
          <ThemePicker />
        </div>
      </Band>
    </div>
  );
}
