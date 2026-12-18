"use client";

import Button from "@components/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@components/DropdownMenu";
import FullTooltip from "@components/FullTooltip";
import InlineLink from "@components/InlineLink";
import { notify } from "@components/Notification";
import { IconInfoCircle } from "@tabler/icons-react";
import {
  CheckCircle2,
  ExternalLinkIcon,
  MonitorIcon,
  MoreVertical,
  ShieldCheck,
  ShieldOff,
  TerminalSquare,
  TimerResetIcon,
  Trash2,
} from "lucide-react";
import { isExitNodesEnabled } from "@utils/netbird";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import React, { useMemo, useState } from "react";
import { useSWRConfig } from "swr";
import { useBypass, useBypassedPeers } from "@/cloud/edr/useBypass";
import { usePeer } from "@/contexts/PeerProvider";
import { usePermissions } from "@/contexts/PermissionsProvider";
import { useDialog } from "@/contexts/DialogProvider";
import { ExitNodeDropdownButton } from "@/modules/exit-node/ExitNodeDropdownButton";
import PeerExitNodeModal from "@/modules/exit-nodes/PeerExitNodeModal";
import { PeerExitNodeMenuItem } from "@/modules/exit-nodes/PeerExitNodeMenuItem";
import { useIntegrations } from "@/modules/integrations/edr/useIntegrations";
import { isSSHSupportedOnOS } from "@/modules/remote-access/osSupport";
import { RDPButton } from "@/modules/remote-access/rdp/RDPButton";
import { SSHButton } from "@/modules/remote-access/ssh/SSHButton";
import { VNCButton } from "@/modules/remote-access/vnc/VNCButton";

export default function PeerActionCell() {
  const [exitNodeModal, setExitNodeModal] = useState(false);
  const { peer, deletePeer, update, toggleSSH, setSSHInstructionsModal } =
    usePeer();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { permission } = usePermissions();
  const { confirm } = useDialog();
  const t = useTranslations("peers");
  const tCommon = useTranslations("common");

  // Approval / EDR-bypass state. We pull this directly so the action
  // menu can offer Approve / Bypass / Revoke without the inline badges
  // that used to live in PeerStatusCell.
  const { isAnyIntegrationEnabled, activeIntegrationName } = useIntegrations();
  const { bypassCompliance, revokeBypass, canBypass } = useBypass();
  const { isBypassed: checkBypassed } = useBypassedPeers();
  const isBypassed = peer.id ? checkBypassed(peer.id) : false;
  const canApprove = permission.peers.update;
  const needsApproval = peer.approval_required;

  const approvePeer = async () => {
    const choice = await confirm({
      title: t("confirmApprove", { name: peer.name }),
      description: t("confirmApproveDescription"),
      confirmText: t("approve"),
      cancelText: tCommon("cancel"),
      type: "default",
    });
    if (!choice) return;
    notify({
      title: t("approveSuccess", { name: peer.name }),
      description: t("approveSuccessDescription"),
      promise: update({
        name: peer.name,
        ssh: peer.ssh_enabled,
        loginExpiration: peer.login_expiration_enabled,
        approval_required: false,
      }).then(() => {
        mutate("/peers");
        mutate("/groups");
      }),
      loadingMessage: t("approveLoading"),
    });
  };

  const handleBypassCompliance = async () => {
    const choice = await confirm({
      title: t("bypassComplianceConfirmTitle", { name: peer.name }),
      description: t("bypassComplianceConfirmDescription"),
      confirmText: t("bypassCompliance"),
      cancelText: tCommon("cancel"),
      type: "warning",
    });
    if (!choice || !peer.id) return;
    notify({
      title: t("bypassComplianceSuccess", { name: peer.name }),
      description: t("bypassComplianceSuccessDescription"),
      promise: bypassCompliance(peer.id),
      loadingMessage: t("bypassComplianceLoading"),
    });
  };

  const handleRevokeBypass = async () => {
    const choice = await confirm({
      title: t("revokeBypassConfirmTitle", { name: peer.name }),
      description: t("revokeBypassConfirmDescription"),
      confirmText: t("revoke"),
      cancelText: tCommon("cancel"),
      type: "warning",
    });
    if (!choice || !peer.id) return;
    notify({
      title: t("revokeBypassSuccess"),
      description: t("revokeBypassSuccessDescription", { name: peer.name }),
      promise: revokeBypass(peer.id),
      loadingMessage: t("revokeBypassLoading"),
    });
  };

  // Which approval items to show:
  //   • Approve  — pending approval AND no EDR integration is on
  //   • Bypass   — pending approval AND EDR is on AND user can bypass
  //   • Revoke   — currently bypassed AND user can revoke
  const showApprove = needsApproval && !isAnyIntegrationEnabled && canApprove;
  const showBypass =
    needsApproval && isAnyIntegrationEnabled && canBypass && !isBypassed;
  const showRevokeBypass = isBypassed && canBypass;
  const showApprovalGroup = showApprove || showBypass || showRevokeBypass;

  const isSSHSupported = isSSHSupportedOnOS(peer?.os);

  const showSSHButton = useMemo(() => {
    if (!isSSHSupported) return false;
    const isClientSSHEnabled = peer?.local_flags?.server_ssh_allowed;
    const isDashboardSSHEnabled = peer?.ssh_enabled;
    if (isDashboardSSHEnabled) return true;
    return !isClientSSHEnabled;
  }, [peer, isSSHSupported]);

  const toggleLoginExpiration = async () => {
    const state = peer.login_expiration_enabled
      ? tCommon("disabled")
      : tCommon("enabled");
    const disableLoginExpiration = peer.login_expiration_enabled;
    notify({
      title: t("loginExpirationUpdated", { state }),
      description: t("loginExpirationUpdateDescription", {
        name: peer.name,
        state,
      }),
      promise: update({
        loginExpiration: !peer.login_expiration_enabled,
        inactivityExpiration: disableLoginExpiration
          ? false
          : peer.inactivity_expiration_enabled,
      }).then(() => {
        mutate("/peers");
        mutate("/groups");
      }),
      loadingMessage: t("loginExpirationUpdating"),
    });
  };

  const disableDashboardSSH = async () => {
    const choice = await confirm({
      title: t("disableSSHConfirmation"),
      description: (
        <div>
          {t("disableSSHDescription")}{" "}
          <InlineLink
            href={"https://docs.netbird.io/manage/peers/ssh"}
            target={"_blank"}
            onClick={(e) => e.stopPropagation()}
          >
            {tCommon("learnMore")}
            <ExternalLinkIcon size={12} />
          </InlineLink>
        </div>
      ),
      confirmText: tCommon("disable"),
      cancelText: tCommon("cancel"),
      type: "warning",
      maxWidthClass: "max-w-xl",
    });
    if (!choice) return;
    toggleSSH(false);
  };

  return (
    <div className={"flex justify-end pr-4 gap-3"}>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          asChild={true}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
        >
          <Button
            variant={"secondary"}
            className={"!px-3 dark:border"}
            border={0}
            data-testid={"peer-actions"}
          >
            <MoreVertical size={16} className={"shrink-0"} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-auto" align="end">
          <DropdownMenuItem
            onClick={() => router.push("/peer?id=" + peer.id)}
            disabled={!permission.peers.read}
          >
            <div className={"flex gap-3 items-center"}>
              <MonitorIcon size={14} className={"shrink-0"} />
              {t("viewDetails")}
            </div>
          </DropdownMenuItem>

          {showApprovalGroup && (
            <>
              <DropdownMenuSeparator />
              {showApprove && (
                <DropdownMenuItem onClick={approvePeer}>
                  <div className={"flex gap-3 items-center"}>
                    <CheckCircle2 size={14} className={"shrink-0"} />
                    {t("approve")}
                  </div>
                </DropdownMenuItem>
              )}
              {showBypass && (
                <FullTooltip
                  className={"w-full block"}
                  content={
                    <div className={"text-xs max-w-xs"}>
                      {t("bypassTooltip", {
                        integrationName: activeIntegrationName,
                      })}
                    </div>
                  }
                >
                  <DropdownMenuItem onClick={handleBypassCompliance}>
                    <div className={"flex gap-3 items-center w-full"}>
                      <ShieldCheck size={14} className={"shrink-0"} />
                      {t("bypassCompliance")}
                    </div>
                  </DropdownMenuItem>
                </FullTooltip>
              )}
              {showRevokeBypass && (
                <DropdownMenuItem onClick={handleRevokeBypass}>
                  <div className={"flex gap-3 items-center"}>
                    <ShieldOff size={14} className={"shrink-0"} />
                    {t("revokeBypass")}
                  </div>
                </DropdownMenuItem>
              )}
            </>
          )}

          {peer.connected && (
            <>
              <DropdownMenuSeparator />
              <SSHButton peer={peer} isDropdown={true} />
              <RDPButton peer={peer} isDropdown={true} />
              <VNCButton peer={peer} isDropdown={true} />
            </>
          )}

          <DropdownMenuSeparator />
          <FullTooltip
            content={
              <div
                className={"flex gap-2 items-center !text-nb-gray-300 text-xs"}
              >
                <IconInfoCircle size={14} />
                <span>{t("expirationDisabledTooltip")}</span>
              </div>
            }
            className={"w-full block"}
            disabled={!!peer.user_id}
          >
            <DropdownMenuItem
              onClick={toggleLoginExpiration}
              disabled={!peer.user_id || !permission.peers.update}
            >
              <div className={"flex gap-3 items-center w-full"}>
                <TimerResetIcon size={14} className={"shrink-0"} />
                {peer.login_expiration_enabled
                  ? t("disableLoginExpiration")
                  : t("enableLoginExpiration")}
              </div>
            </DropdownMenuItem>
          </FullTooltip>

          {showSSHButton && (
            <DropdownMenuItem
              onClick={() =>
                peer.ssh_enabled
                  ? disableDashboardSSH()
                  : setSSHInstructionsModal(true)
              }
              disabled={!permission.peers.update}
            >
              <div className={"flex gap-3 items-center w-full"}>
                <TerminalSquare size={14} className={"shrink-0"} />
                <div className={"flex justify-between items-center w-full"}>
                  {peer.ssh_enabled ? t("disableSSH") : t("enableSSH")}
                </div>
              </div>
            </DropdownMenuItem>
          )}

          {isExitNodesEnabled() ? (
            <PeerExitNodeMenuItem
              peer={peer}
              onSelect={() => setExitNodeModal(true)}
            />
          ) : (
            <ExitNodeDropdownButton peer={peer} />
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={deletePeer}
            variant={"danger"}
            disabled={!permission.peers.delete}
          >
            <div className={"flex gap-3 items-center"}>
              <Trash2 size={14} className={"shrink-0"} />
              {tCommon("delete")}
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {isExitNodesEnabled() && (
        <PeerExitNodeModal
          peerId={peer.id}
          open={exitNodeModal}
          onClose={() => setExitNodeModal(false)}
        />
      )}
    </div>
  );
}
