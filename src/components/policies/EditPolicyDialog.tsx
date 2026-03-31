"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save, X, Search, Database, Folder } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AccessRule, UpdateAccessRulePayload } from "@/types/access";
import { PERMISSION_PRESETS } from "@/lib/policy-presets";

interface EditPolicyPanelProps {
  rule: AccessRule;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (ruleId: string, updates: UpdateAccessRulePayload) => Promise<void>;
}

function arraysEqual(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

function inferPreset(actions: string[]): string {
  const normalized = [...actions].sort();
  for (const [key, preset] of Object.entries(PERMISSION_PRESETS)) {
    if (arraysEqual(normalized, [...preset.actions].sort())) {
      return key;
    }
  }
  return "custom";
}

export function EditPolicyDialog({ rule, isSaving, onCancel, onSave }: EditPolicyPanelProps) {
  const allActions = useMemo(() => {
    const set = new Set<string>();
    for (const preset of Object.values(PERMISSION_PRESETS)) {
      for (const action of preset.actions) set.add(action);
    }
    for (const action of rule.actions) set.add(action);
    return Array.from(set).sort();
  }, [rule.actions]);

  const [scopeType, setScopeType] = useState<"bucket" | "prefix">("bucket");
  const [resourceText, setResourceText] = useState("");
  const [notes, setNotes] = useState("");
  const [effect, setEffect] = useState<"Allow" | "Deny">("Allow");
  const [selectedActions, setSelectedActions] = useState<string[]>([]);
  const [actionQuery, setActionQuery] = useState("");

  useEffect(() => {
    setScopeType(rule.scope_type);
    setResourceText(rule.resources?.join(", ") || "");
    setNotes(rule.notes || "");
    setEffect(rule.effect || "Allow");
    setSelectedActions(rule.actions || []);
    setActionQuery("");
  }, [rule]);

  const filteredActions = useMemo(() => {
    const q = actionQuery.trim().toLowerCase();
    if (!q) return allActions;
    return allActions.filter((action) => action.toLowerCase().includes(q));
  }, [actionQuery, allActions]);

  const toggleAction = (action: string, checked: boolean) => {
    if (checked) {
      setSelectedActions((prev) => Array.from(new Set([...prev, action])));
    } else {
      setSelectedActions((prev) => prev.filter((a) => a !== action));
    }
  };

  const handleSubmit = async () => {
    const resources =
      scopeType === "prefix"
        ? resourceText
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean)
        : null;

    const payload: UpdateAccessRulePayload = {
      bucket_name: rule.bucket_name,
      bucket_region: rule.bucket_region,
      effect,
      actions: selectedActions,
      permission_preset: inferPreset(selectedActions),
      scope_type: scopeType,
      resources,
      notes: notes.trim() || null,
    };

    await onSave(rule.id, payload);
  };

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]">Edit policy</h3>
          <p className="text-sm sm:text-base text-gray-600">
            {rule.bucket_name} - {rule.bucket_region}
          </p>
        </div>
        <Button className="cursor-pointer" variant="ghost" size="icon" onClick={onCancel}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <Label className="text-sm sm:text-base font-semibold text-[#23272E]">Scope</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setScopeType("bucket")}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm sm:text-base text-gray-600 transition-colors",
              scopeType === "bucket" ? "border-primary/50 bg-primary/5" : "hover:bg-muted"
            )}
          >
            <Database className="h-4 w-4" />
            Entire bucket
          </button>
          <button
            type="button"
            onClick={() => setScopeType("prefix")}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm sm:text-base text-gray-600 transition-colors",
              scopeType === "prefix" ? "border-primary/50 bg-primary/5" : "hover:bg-muted"
            )}
          >
            <Folder className="h-4 w-4" />
            Prefix paths
          </button>
        </div>

        {scopeType === "prefix" ? (
          <Input
            placeholder="folder-a/, docs/reports/"
            value={resourceText}
            onChange={(e) => setResourceText(e.target.value)}
          />
        ) : null}
      </div>

      <div className="space-y-2">
        <Label className="text-sm sm:text-base font-semibold text-[#23272E]">Effect</Label>
        <Select value={effect} onValueChange={(value) => setEffect(value as "Allow" | "Deny")}>
          <SelectTrigger>
            <SelectValue placeholder="Select effect" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Allow">Allow</SelectItem>
            <SelectItem value="Deny">Deny</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm sm:text-base font-semibold text-[#23272E]">Actions</Label>
          <Badge variant="default" className="bg-blue-600 text-white">{selectedActions.length} selected</Badge>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={actionQuery}
            onChange={(e) => setActionQuery(e.target.value)}
            placeholder="Search actions..."
            className="pl-9"
          />
        </div>

        <div className="max-h-56 space-y-2 overflow-auto rounded-md border p-2">
          {filteredActions.length ? (
            filteredActions.map((action) => {
              const checked = selectedActions.includes(action);
              return (
                <label
                  key={action}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                    checked ? "bg-primary/5" : "hover:bg-muted"
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => toggleAction(action, Boolean(v))}
                  />
                  <span className="font-mono text-xs">{action}</span>
                </label>
              );
            })
          ) : (
            <p className="px-2 py-4 text-center text-sm text-muted-foreground">No actions match your search.</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm sm:text-base font-semibold text-[#23272E]">Policy name</Label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional policy name"
        />
      </div>

      <div className="flex justify-end gap-2 border-t pt-3">
        <Button className="cursor-pointer" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button className="cursor-pointer bg-blue-600 hover:bg-blue-700" onClick={handleSubmit} disabled={isSaving || selectedActions.length === 0}>
          <Save className="h-4 w-4" />
          {isSaving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
