import Badge from "@components/Badge";
import { Checkbox } from "@components/Checkbox";
import HelpText from "@components/HelpText";
import { Input } from "@components/Input";
import { Label } from "@components/Label";
import { useTranslations } from "next-intl";
import * as React from "react";
import { EventType } from "@/interfaces/EventStream";
import {
  fromApiEventTypes,
  localizedEventTypes,
} from "@/modules/integrations/event-streaming/eventTypes";

type Props = {
  name: string;
  onNameChange: (name: string) => void;
  eventTypes: EventType[];
  onEventTypesChange: (value: EventType[]) => void;
};

/** The settings every integration has: its name and the event types it receives. */
export function StreamFields({
  name,
  onNameChange,
  eventTypes,
  onEventTypesChange,
}: Readonly<Props>) {
  const t = useTranslations("integrations");
  const tCommon = useTranslations("common");
  return (
    <>
      <div className={"mt-6"}>
        <Label>{tCommon("name")}</Label>
        <HelpText>{t("eventStreamingNameHelp")}</HelpText>
        <Input
          maxWidthClass={"w-full"}
          placeholder={"Security SIEM"}
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
        />
      </div>
      <EventTypesSelector value={eventTypes} onChange={onEventTypesChange} />
    </>
  );
}

/** Which event types an integration receives. At least one stays selected. */
function EventTypesSelector({
  value,
  onChange,
}: Readonly<{ value: EventType[]; onChange: (value: EventType[]) => void }>) {
  const t = useTranslations("integrations");
  const toggle = (type: EventType) =>
    onChange(
      value.includes(type) ? value.filter((t) => t !== type) : [...value, type],
    );

  return (
    <div className={"mt-6"}>
      <Label>{t("eventStreamingEventsToSend")}</Label>
      <HelpText>{t("eventStreamingEventsToSendHelp")}</HelpText>
      <div className={"flex flex-col gap-3 mt-3"}>
        {localizedEventTypes(t).map((type) => {
          const checked = value.includes(type.value);
          return (
            <label
              key={type.value}
              className={"flex gap-3 items-start cursor-pointer"}
            >
              <Checkbox
                checked={checked}
                disabled={checked && value.length === 1}
                onCheckedChange={() => toggle(type.value)}
              />
              <div className={"text-sm"}>
                <div className={"text-nb-gray-100"}>{type.label}</div>
                <div className={"text-nb-gray-400 text-xs"}>
                  {type.description}
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}

/** The event types an integration receives. */
export function EventTypeBadges({ types }: Readonly<{ types?: EventType[] }>) {
  const t = useTranslations("integrations");
  const selected = fromApiEventTypes(types);
  return (
    <div className={"flex gap-2 items-center flex-wrap"}>
      {localizedEventTypes(t)
        .filter((type) => selected.includes(type.value))
        .map((type) => (
          <Badge key={type.value} variant={"gray"} size={"xs"}>
            {type.label}
          </Badge>
        ))}
    </div>
  );
}
