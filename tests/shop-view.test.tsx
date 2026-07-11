import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShopView from "../src/features/shop/ShopView";
import { createInitialAccount } from "../src/game/gacha";

describe("ShopView preview guard", () => {
  afterEach(() => vi.useRealTimers());

  it("counts and displays only the rolling 30-day preview window", () => {
    const now = new Date("2026-07-11T12:00:00.000Z");
    vi.setSystemTime(now);
    const account = createInitialAccount();
    account.spendLimitUsd = 20;
    account.purchasePreviewHistory = [
      {
        productId: "founder_pack",
        title: "Старый preview",
        priceUsd: 50,
        at: new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000).toISOString(),
        mode: "preview"
      }
    ];
    const onClear = vi.fn();

    render(
      <ShopView
        account={account}
        onSpendLimitChange={vi.fn()}
        onPreviewPurchase={vi.fn()}
        onClearPreviewHistory={onClear}
      />
    );

    expect((screen.getAllByRole("button", { name: "Поддержать" })[0] as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText("Старый preview")).toBeNull();
    expect(screen.queryByRole("button", { name: /Очистить preview-сценарий/i })).toBeNull();
    expect(screen.getByText(/История появится после нажатий/i)).toBeTruthy();
  });

  it("lets the user clear active preview history", () => {
    const account = createInitialAccount();
    account.purchasePreviewHistory = [
      {
        productId: "founder_pack",
        title: "Свежий preview",
        priceUsd: 14.99,
        at: new Date().toISOString(),
        mode: "preview"
      }
    ];
    const onClear = vi.fn();

    render(
      <ShopView
        account={account}
        onSpendLimitChange={vi.fn()}
        onPreviewPurchase={vi.fn()}
        onClearPreviewHistory={onClear}
      />
    );
    expect(screen.getByText("Свежий preview")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Очистить preview-сценарий/i }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
