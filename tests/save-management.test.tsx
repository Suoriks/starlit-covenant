import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MAX_SAVE_IMPORT_BYTES, SaveManagementPanel } from "../src/components/SaveManagement";
import { createInitialAccount } from "../src/game/gacha";

describe("SaveManagementPanel", () => {
  it("rejects oversized imports before reading or decoding them", () => {
    const onImport = vi.fn(() => ({ ok: true, message: "imported" }));
    const { container } = render(<SaveManagementPanel account={createInitialAccount()} onImport={onImport} />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(["{}"], "oversized.json", { type: "application/json" });
    Object.defineProperty(file, "size", { value: MAX_SAVE_IMPORT_BYTES + 1 });

    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByRole("alert").textContent).toMatch(/слишком большой/i);
    expect(onImport).not.toHaveBeenCalled();
  });
});
