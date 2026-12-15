import { ToggleSwitch } from "@components/ToggleSwitch";
import { useTranslations } from "next-intl";
import * as React from "react";
import { ExitNode } from "@/interfaces/ExitNode";
import { useExitNodes } from "@/modules/exit-nodes/ExitNodesProvider";
import { useExitNodePermissions } from "@/modules/exit-nodes/useExitNodePermissions";

type Props = {
  exitNode: ExitNode;
};

export default function ExitNodeAutoApplyCell({ exitNode }: Readonly<Props>) {
  const t = useTranslations("exitNodes");
  const permission = useExitNodePermissions();
  const { updateExitNode } = useExitNodes();

  const toggle = (auto_apply: boolean) =>
    updateExitNode(
      exitNode,
      { auto_apply },
      auto_apply ? t("autoApplyEnabled") : t("autoApplyDisabled"),
    );

  return (
    <div className={"flex items-center"} onClick={(e) => e.stopPropagation()}>
      <ToggleSwitch
        checked={exitNode.auto_apply}
        size={"small"}
        onClick={() => toggle(!exitNode.auto_apply)}
        disabled={!permission?.update}
        aria-label={t("autoApplyAriaLabel", { name: exitNode.name })}
      />
    </div>
  );
}
