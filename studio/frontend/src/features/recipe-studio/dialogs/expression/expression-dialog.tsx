// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ReactElement } from "react";
import { useMemo } from "react";
import { useRecipeStudioStore } from "../../stores/recipe-studio";
import type { ExpressionConfig, ExpressionDtype } from "../../types";
import { findInvalidJinjaReferences } from "../../utils/refs";
import { getAvailableVariables } from "../../utils/variables";
import { AvailableVariables } from "../shared/available-variables";
import { FieldLabel } from "../shared/field-label";
import { NameField } from "../shared/name-field";
import { translate } from "@/i18n";

const DTYPE_OPTIONS: ExpressionDtype[] = ["str", "int", "float", "bool"];

type ExpressionDialogProps = {
  config: ExpressionConfig;
  onUpdate: (patch: Partial<ExpressionConfig>) => void;
};

export function ExpressionDialog({
  config,
  onUpdate,
}: ExpressionDialogProps): ReactElement {
  const configs = useRecipeStudioStore((state) => state.configs);
  const dtypeId = `${config.id}-dtype`;
  const exprId = `${config.id}-expr`;
  const validReferences = useMemo(
    () => getAvailableVariables(configs, config.id),
    [configs, config.id],
  );
  const invalidExprRefs = useMemo(
    () => findInvalidJinjaReferences(config.expr, validReferences),
    [config.expr, validReferences],
  );
  const invalidExprText = invalidExprRefs
    .slice(0, 3)
    .map((ref) => `{{ ${ref} }}`)
    .join(", ");
  const updateField = <K extends keyof ExpressionConfig>(
    key: K,
    value: ExpressionConfig[K],
  ) => {
    onUpdate({ [key]: value } as Partial<ExpressionConfig>);
  };
  return (
    <div className="space-y-4">
      <AvailableVariables configId={config.id} />
      <NameField
        value={config.name}
        onChange={(value) => onUpdate({ name: value })}
      />
      <div className="grid gap-1.5">
        <FieldLabel
          label={translate("recipeStudio.page.output_type")}
          htmlFor={dtypeId}
          hint={translate("recipeStudio.page.choose_how_this_formula_should_be_stored_in_the_final_datase")}
        />
        <Select
          value={config.dtype}
          onValueChange={(value) =>
            updateField("dtype", value as ExpressionDtype)
          }
        >
          <SelectTrigger className="nodrag w-full" id={dtypeId}>
            <SelectValue placeholder={translate("recipeStudio.page.select_type")} />
          </SelectTrigger>
          <SelectContent>
            {DTYPE_OPTIONS.map((dtype) => (
              <SelectItem key={dtype} value={dtype}>
                {dtype}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5">
        <FieldLabel
          label={translate("recipeStudio.page.formula")}
          htmlFor={exprId}
          hint={translate("recipeStudio.page.build_this_field_from_other_fields")}
        />
        <Textarea
          id={exprId}
          className="corner-squircle nodrag"
          aria-invalid={invalidExprRefs.length > 0}
          placeholder="{{ category_1 }} - {{ subcategory_1 }}"
          value={config.expr}
          onChange={(event) => updateField("expr", event.target.value)}
        />
        {invalidExprRefs.length > 0 && (
          <p className="text-xs text-destructive">
            Unknown field: {invalidExprText}
            {invalidExprRefs.length > 3
              ? ` +${invalidExprRefs.length - 3} more`
              : ""}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Insert other fields like {"{{ field_name }}"}.
        </p>
      </div>
    </div>
  );
}
