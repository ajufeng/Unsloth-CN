// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ReactElement } from "react";
import { translate } from "@/i18n";

type DialogShellProps = {
  title?: string;
  description?: string;
};

export function DialogShell({
  title = translate("recipeStudio.page.edit_step"),
  description = translate("recipeStudio.page.update_this_step_before_you_run_the_recipe"),
}: DialogShellProps): ReactElement {
  return (
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
    </DialogHeader>
  );
}
