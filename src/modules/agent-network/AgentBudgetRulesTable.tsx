"use client";

import Badge from "@components/Badge";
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
import SquareIcon from "@components/SquareIcon";
import { DataTable } from "@components/table/DataTable";
import DataTableHeader from "@components/table/DataTableHeader";
import GetStartedTest from "@components/ui/GetStartedTest";
import MultipleGroups from "@components/ui/MultipleGroups";
import { ToggleSwitch } from "@components/ToggleSwitch";
import { IconCirclePlus } from "@tabler/icons-react";
import { ColumnDef, SortingState } from "@tanstack/react-table";
import { cn } from "@utils/helpers";
import dayjs from "dayjs";
import {
  CircleUser,
  ExternalLinkIcon,
  Gauge,
  Globe2,
  MoreVertical,
  PencilLineIcon,
  PlusCircle,
  Power,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from "lucide-react";
import { usePathname } from "next/navigation";
import React, { useMemo, useState } from "react";
import { useDialog } from "@/contexts/DialogProvider";
import { useGroups } from "@/contexts/GroupsProvider";
import { useUsers } from "@/contexts/UsersProvider";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Group } from "@/interfaces/Group";
import { useAIProviders } from "@/modules/agent-network/AIProvidersProvider";
import ActiveInactiveRow from "@/modules/common-table-rows/ActiveInactiveRow";
import EmptyRow from "@/modules/common-table-rows/EmptyRow";
import AgentBudgetRuleModal from "@/modules/agent-network/AgentBudgetRuleModal";
import {
  AgentBudgetRule,
  PolicyBudgetLimit,
  PolicyTokenLimit,
} from "@/modules/agent-network/data/mockData";
import { useTranslations } from "next-intl";

function NameCell({ rule }: { rule: AgentBudgetRule }) {
  return (
    <ActiveInactiveRow
      active={rule.enabled}
      inactiveDot={"gray"}
      text={rule.name}
      data-testid={rule.name}
      fluid={true}
    />
  );
}

function EnabledCell({ rule }: { rule: AgentBudgetRule }) {
  const { toggleBudgetRule } = useAIProviders();
  return (
    <div className={"flex min-w-[0px]"}>
      <ToggleSwitch
        checked={rule.enabled}
        size={"small"}
        onClick={(e) => {
          e.stopPropagation();
          toggleBudgetRule(rule.id);
        }}
      />
    </div>
  );
}

function TargetGroupsCell({ rule }: { rule: AgentBudgetRule }) {
  const t = useTranslations("agentNetwork");
  const { groups: realGroups } = useGroups();
  if (rule.targetGroups.length === 0 && rule.targetUsers.length === 0) {
    return (
      <Badge variant={"blue"} className={"whitespace-nowrap"}>
        <Globe2 size={12} />
        {t("accountWide")}
      </Badge>
    );
  }
  if (rule.targetGroups.length === 0) return <EmptyRow />;
  const groups: Group[] = rule.targetGroups.map((id) => {
    const real = realGroups?.find((g) => g.id === id);
    if (real) return real;
    return { id, name: id, peers_count: 0 } as Group;
  });
  return (
    <MultipleGroups
      groups={groups}
      label={t("targetGroups")}
      description={t("targetGroupsLimitCellDescription")}
    />
  );
}

function TargetUsersCell({ rule }: { rule: AgentBudgetRule }) {
  const { users: allUsers } = useUsers();
  if (rule.targetUsers.length === 0) return <EmptyRow />;
  const resolved = rule.targetUsers.map((id) => {
    const u = allUsers?.find((au) => au.id === id);
    return {
      id,
      label: u?.name || u?.email || id,
      sub: u?.email && u?.name ? u.email : undefined,
    };
  });
  const first = resolved[0];
  const rest = resolved.slice(1);
  return (
    <div className={"flex"}>
      <FullTooltip
        content={
          <div className={"flex flex-col gap-1 text-xs"}>
            {resolved.map((r) => (
              <div key={r.id}>
                {r.label}
                {r.sub ? (
                  <span className={"text-nb-gray-400"}> · {r.sub}</span>
                ) : null}
              </div>
            ))}
          </div>
        }
      >
        <div className={"inline-flex items-center gap-2 z-0"}>
          <Badge
            variant={"gray-ghost"}
            useHover={true}
            className={"whitespace-nowrap"}
          >
            <CircleUser size={12} />
            {first.label}
          </Badge>
          {rest.length > 0 && (
            <Badge
              variant={"gray-ghost"}
              useHover={true}
              className={"px-3 gap-2 whitespace-nowrap"}
            >
              + {rest.length}
            </Badge>
          )}
        </div>
      </FullTooltip>
    </div>
  );
}

function TokenCapCell({ rule }: { rule: AgentBudgetRule }) {
  const t = useTranslations("agentNetwork");
  const tl = rule.limits.tokenLimit;
  if (!tl.enabled) return <EmptyRow />;
  return (
    <FullTooltip
      content={
        <div className={"text-xs space-y-0.5"}>
          <div className={"font-semibold"}>{t("tokenLimit")}</div>
          <div>{t("groupCapTooltip", { value: capDisplay(tl.groupCap, false) })}</div>
          <div>
            {t("individualCapTooltip", {
              value: capDisplay(tl.userCap, false),
            })}
          </div>
          <div>
            {t("resetsEveryTooltip", {
              window: formatLimitWindow(tl.windowSeconds),
            })}
          </div>
        </div>
      }
    >
      <Badge variant={"gray"} useHover={true}>
        <Gauge size={14} className={"text-indigo-400"} />
        {formatTokenLimit(tl)}
      </Badge>
    </FullTooltip>
  );
}

function BudgetCapCell({ rule }: { rule: AgentBudgetRule }) {
  const t = useTranslations("agentNetwork");
  const bl = rule.limits.budgetLimit;
  if (!bl.enabled) return <EmptyRow />;
  return (
    <FullTooltip
      content={
        <div className={"text-xs space-y-0.5"}>
          <div className={"font-semibold"}>{t("budgetLimit")}</div>
          <div>
            {t("groupCapTooltip", { value: capDisplay(bl.groupCapUsd, true) })}
          </div>
          <div>
            {t("individualCapTooltip", {
              value: capDisplay(bl.userCapUsd, true),
            })}
          </div>
          <div>
            {t("resetsEveryTooltip", {
              window: formatLimitWindow(bl.windowSeconds),
            })}
          </div>
        </div>
      }
    >
      <Badge variant={"gray"} useHover={true}>
        <Wallet size={14} className={"text-amber-400"} />
        {formatBudgetLimit(bl)}
      </Badge>
    </FullTooltip>
  );
}

function UpdatedCell({ rule }: { rule: AgentBudgetRule }) {
  if (!rule.updatedAt) return <EmptyRow />;
  return (
    <div className={"text-xs text-nb-gray-300"}>
      {dayjs(rule.updatedAt).format("MMM D, YYYY")}
    </div>
  );
}

function formatTokenLimit(l: PolicyTokenLimit): string {
  return `${capDisplay(l.groupCap, false)} · ${capDisplay(l.userCap, false)}`;
}

function formatBudgetLimit(l: PolicyBudgetLimit): string {
  return `${capDisplay(l.groupCapUsd, true)} · ${capDisplay(l.userCapUsd, true)}`;
}

function capDisplay(value: number, isUsd: boolean): string {
  if (!value) return "—";
  const compact = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
  return isUsd ? `$${compact}` : compact;
}

function formatLimitWindow(seconds: number): string {
  if (seconds <= 0) return "—";
  if (seconds < 3600) {
    const minutes = Math.round(seconds / 60);
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }
  if (seconds < 86_400) {
    const hours = Math.round(seconds / 3600);
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const days = Math.floor(seconds / 86_400);
  const remHours = Math.round((seconds % 86_400) / 3600);
  if (remHours === 0) return `${days} day${days === 1 ? "" : "s"}`;
  return `${days}d ${remHours}h`;
}

function ActionsCell({
  rule,
  onEdit,
}: {
  rule: AgentBudgetRule;
  onEdit: (r: AgentBudgetRule) => void;
}) {
  const t = useTranslations("agentNetwork");
  const tCommon = useTranslations("common");
  const tPolicies = useTranslations("policies");
  const { confirm } = useDialog();
  const { toggleBudgetRule, deleteBudgetRule } = useAIProviders();

  const onDelete = async () => {
    const ok = await confirm({
      title: t("deleteGlobalLimitTitle", { name: rule.name }),
      description: t("deleteGlobalLimitConfirm"),
      confirmText: tCommon("delete"),
      cancelText: tCommon("cancel"),
      type: "danger",
    });
    if (!ok) return;
    deleteBudgetRule(rule.id);
  };

  return (
    <div className={"flex justify-end pr-4"}>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          asChild={true}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
        >
          <Button variant={"secondary"} className={"!px-3"}>
            <MoreVertical size={16} className={"shrink-0"} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className={"w-auto"} align={"end"}>
          <DropdownMenuItem onClick={() => onEdit(rule)}>
            <div className={"flex gap-3 items-center"}>
              <PencilLineIcon size={14} className={"shrink-0"} />
              {t("editRule")}
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toggleBudgetRule(rule.id)}>
            <div className={"flex gap-3 items-center"}>
              <Power size={14} className={"shrink-0"} />
              {rule.enabled ? tCommon("disable") : tPolicies("enable")}
            </div>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onDelete} variant={"danger"}>
            <div className={"flex gap-3 items-center"}>
              <Trash2 size={14} className={"shrink-0"} />
              {tCommon("delete")}
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function AgentBudgetRulesTable() {
  const t = useTranslations("agentNetwork");
  const tCommon = useTranslations("common");
  const path = usePathname();
  const { budgetRules, budgetRulesLoading } = useAIProviders();

  const [sorting, setSorting] = useLocalStorage<SortingState>(
    "netbird-table-sort" + path + "-budget-rules",
    [{ id: "name", desc: false }],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [editRule, setEditRule] = useState<AgentBudgetRule | undefined>(
    undefined,
  );

  const openEdit = (r: AgentBudgetRule) => {
    setEditRule(r);
    setCreateOpen(true);
  };

  const columns: ColumnDef<AgentBudgetRule>[] = useMemo(
    () => [
      {
        id: "name",
        accessorKey: "name",
        sortingFn: "text",
        header: ({ column }) => (
          <DataTableHeader column={column}>{tCommon("name")}</DataTableHeader>
        ),
        meta: { minWidth: 240 },
        cell: ({ row }) => <NameCell rule={row.original} />,
      },
      {
        id: "enabled",
        accessorFn: (r) => (r.enabled ? 1 : 0),
        sortingFn: "basic",
        header: ({ column }) => (
          <DataTableHeader column={column}>{tCommon("enabled")}</DataTableHeader>
        ),
        meta: { fit: true },
        cell: ({ row }) => <EnabledCell rule={row.original} />,
      },
      {
        id: "targetGroups",
        accessorFn: (r) => r.targetGroups.length,
        sortingFn: "basic",
        header: ({ column }) => (
          <DataTableHeader column={column}>{t("targetGroups")}</DataTableHeader>
        ),
        cell: ({ row }) => <TargetGroupsCell rule={row.original} />,
      },
      {
        id: "targetUsers",
        accessorFn: (r) => r.targetUsers.length,
        sortingFn: "basic",
        header: ({ column }) => (
          <DataTableHeader column={column}>{t("targetUsers")}</DataTableHeader>
        ),
        cell: ({ row }) => <TargetUsersCell rule={row.original} />,
      },
      {
        id: "tokenCap",
        accessorFn: (r) =>
          r.limits.tokenLimit.enabled ? r.limits.tokenLimit.groupCap : 0,
        sortingFn: "basic",
        header: ({ column }) => (
          <DataTableHeader column={column}>{t("tokenCap")}</DataTableHeader>
        ),
        cell: ({ row }) => <TokenCapCell rule={row.original} />,
      },
      {
        id: "budgetCap",
        accessorFn: (r) =>
          r.limits.budgetLimit.enabled ? r.limits.budgetLimit.groupCapUsd : 0,
        sortingFn: "basic",
        header: ({ column }) => (
          <DataTableHeader column={column}>{t("budgetCap")}</DataTableHeader>
        ),
        cell: ({ row }) => <BudgetCapCell rule={row.original} />,
      },
      {
        id: "updatedAt",
        accessorKey: "updatedAt",
        sortingFn: "datetime",
        header: ({ column }) => (
          <DataTableHeader column={column}>{t("updated")}</DataTableHeader>
        ),
        cell: ({ row }) => <UpdatedCell rule={row.original} />,
      },
      {
        id: "actions",
        accessorKey: "id",
        header: "",
        meta: { fit: true },
        cell: ({ row }) => (
          <ActionsCell rule={row.original} onEdit={(r) => openEdit(r)} />
        ),
      },
    ],
    [],
  );

  return (
    <>
      {createOpen && (
        <AgentBudgetRuleModal
          open={createOpen}
          onOpenChange={(o) => {
            setCreateOpen(o);
            if (!o) {
              setEditRule(undefined);
            }
          }}
          rule={editRule}
        />
      )}

      <DataTable
        isLoading={budgetRulesLoading}
        text={t("globalLimitsTitle")}
        sorting={sorting}
        setSorting={setSorting}
        columns={columns}
        data={budgetRules}
        searchPlaceholder={t("searchGlobalLimitsPlaceholder")}
        onRowClick={(row) => openEdit(row.original)}
        getStartedCard={
          <GetStartedTest
            icon={
              <SquareIcon
                icon={
                  <SlidersHorizontal
                    className={"text-nb-gray-200"}
                    size={20}
                  />
                }
                color={"gray"}
                size={"large"}
              />
            }
            title={t("setGlobalLimitTitle")}
            description={t("setGlobalLimitDescription")}
            button={
              <Button
                variant={"primary"}
                onClick={() => {
                  setEditRule(undefined);
                  setCreateOpen(true);
                }}
              >
                <PlusCircle size={16} />
                {t("addGlobalLimit")}
              </Button>
            }
            learnMore={
              <>
                {tCommon("learnMoreAbout")}
                <InlineLink
                  href={"https://docs.netbird.io/agent-network"}
                  target={"_blank"}
                >
                  {t("brand")}
                  <ExternalLinkIcon size={12} />
                </InlineLink>
              </>
            }
          />
        }
        rightSide={() =>
          budgetRules.length > 0 && (
            <div className={cn("gap-x-4 ml-auto flex")}>
              <Button
                variant={"primary"}
                onClick={() => {
                  setEditRule(undefined);
                  setCreateOpen(true);
                }}
              >
                <IconCirclePlus size={16} />
                {t("addGlobalLimit")}
              </Button>
            </div>
          )
        }
        initialPageSize={25}
      />
    </>
  );
}
