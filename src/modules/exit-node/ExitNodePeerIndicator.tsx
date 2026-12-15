import FullTooltip from "@components/FullTooltip";
import { IconDirectionSign } from "@tabler/icons-react";
import { cn } from "@utils/helpers";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Peer } from "@/interfaces/Peer";
import { useHasExitNodes } from "@/modules/exit-node/useHasExitNodes";
import { usePeerExitNode } from "@/modules/exit-nodes/usePeerExitNode";

type Props = {
  peer: Peer;
};

/**
 * Marks a peer that routes internet traffic: one in an exit node, or one
 * with a legacy 0.0.0.0/0 route not converted to an exit node yet. Green
 * when it is applied automatically.
 */
export const ExitNodePeerIndicator = ({ peer }: Props) => {
  const t = useTranslations("peerExitNode");
  const { exitNode } = usePeerExitNode(peer.id);
  const legacy = useHasExitNodes(peer);

  let autoApplied: boolean;
  let tooltip: React.ReactNode;
  if (exitNode) {
    autoApplied = exitNode.enabled && exitNode.auto_apply;
    // The values are written out at each call so the catalogue checker can see
    // that every rich tag and the node name are supplied.
    tooltip = autoApplied
      ? t.rich("exitNodeAutoApplied", {
          node: (chunks: React.ReactNode) => (
            <span className={"text-white font-medium"}>{chunks}</span>
          ),
          name: exitNode.name,
        })
      : exitNode.enabled
      ? t.rich("exitNodeManual", {
          node: (chunks: React.ReactNode) => (
            <span className={"text-white font-medium"}>{chunks}</span>
          ),
          name: exitNode.name,
        })
      : t.rich("exitNodeDisabled", {
          node: (chunks: React.ReactNode) => (
            <span className={"text-white font-medium"}>{chunks}</span>
          ),
          name: exitNode.name,
        });
  } else if (legacy.hasExitNode) {
    autoApplied = legacy.skipAutoApply === false;
    tooltip = autoApplied ? t("legacyAutoApplied") : t("legacyManual");
  } else {
    return null;
  }

  return (
    <FullTooltip content={<div className={"text-xs max-w-xs"}>{tooltip}</div>}>
      <IconDirectionSign
        size={15}
        className={cn(
          "shrink-0",
          autoApplied ? "text-green-400" : "text-yellow-400",
        )}
        data-testid={"peer-exit-node-indicator"}
      />
    </FullTooltip>
  );
};
