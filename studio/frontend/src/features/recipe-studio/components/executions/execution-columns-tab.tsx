// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import type { ReactElement } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AnalysisColumnStat } from "./executions-view-helpers";
import { translate } from "@/i18n";

type ExecutionColumnsTabProps = {
  analysisColumns: AnalysisColumnStat[];
};

export function ExecutionColumnsTab({
  analysisColumns,
}: ExecutionColumnsTabProps): ReactElement {
  return (
    <div className="mt-3 rounded-lg border p-3">
      <p className="mb-2 text-sm font-semibold">{translate("recipeStudio.page.column_statistics")}</p>
      {analysisColumns.length === 0 ? (
        <p className="text-xs text-muted-foreground">{translate("recipeStudio.page.no_column_statistics_yet")}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{translate("recipeStudio.page.column")}</TableHead>
              <TableHead>{translate("recipeStudio.page.type")}</TableHead>
              <TableHead>{translate("recipeStudio.page.data_type")}</TableHead>
              <TableHead>{translate("recipeStudio.page.unique")}</TableHead>
              <TableHead>{translate("recipeStudio.page.nulls")}</TableHead>
              <TableHead>{translate("recipeStudio.page.input_tok_avg")}</TableHead>
              <TableHead>{translate("recipeStudio.page.output_tok_avg")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {analysisColumns.map((column) => (
              <TableRow key={column.column_name}>
                <TableCell>{column.column_name}</TableCell>
                <TableCell>{column.column_type}</TableCell>
                <TableCell>{column.simple_dtype}</TableCell>
                <TableCell>{column.num_unique ?? "--"}</TableCell>
                <TableCell>{column.num_null ?? "--"}</TableCell>
                <TableCell>{column.input_tokens_mean ?? "--"}</TableCell>
                <TableCell>{column.output_tokens_mean ?? "--"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
