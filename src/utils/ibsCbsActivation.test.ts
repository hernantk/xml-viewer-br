// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import {
  IBS_CBS_AUTO_ACTIVATED_2027_KEY,
  SHOW_IBS_CBS_KEY,
  getMsUntilIbsCbsAutoActivation,
  isIbsCbsAutoActivationActive,
  resolveInitialShowIbsCbs,
} from "./ibsCbsActivation";

describe("ibsCbsActivation", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("considera a ativação automática inativa até 31/12/2026 e ativa a partir de 01/01/2027", () => {
    const dec31 = new Date(2026, 11, 31, 23, 59, 59, 999);
    const jan01 = new Date(2027, 0, 1, 0, 0, 0, 0);

    expect(isIbsCbsAutoActivationActive(dec31)).toBe(false);
    expect(isIbsCbsAutoActivationActive(jan01)).toBe(true);
    expect(getMsUntilIbsCbsAutoActivation(dec31)).toBe(1);
    expect(getMsUntilIbsCbsAutoActivation(jan01)).toBeNull();
  });

  it("mantém desativado por padrão antes de 01/01/2027 e respeita ativação manual", () => {
    const dec2026 = new Date(2026, 11, 17, 12, 0, 0);

    expect(resolveInitialShowIbsCbs(localStorage, dec2026)).toEqual({
      enabled: false,
      mutatedStorage: false,
    });

    localStorage.setItem(SHOW_IBS_CBS_KEY, "1");
    expect(resolveInitialShowIbsCbs(localStorage, dec2026)).toEqual({
      enabled: true,
      mutatedStorage: false,
    });
  });

  it("ativa automaticamente em 01/01/2027 mesmo para usuários sem preferência salva ou com 0 legado de 2026", () => {
    const jan2027 = new Date(2027, 0, 1, 0, 0, 0);
    localStorage.setItem(SHOW_IBS_CBS_KEY, "0");

    const result = resolveInitialShowIbsCbs(localStorage, jan2027);

    expect(result).toEqual({ enabled: true, mutatedStorage: true });
    expect(localStorage.getItem(SHOW_IBS_CBS_KEY)).toBe("1");
    expect(localStorage.getItem(IBS_CBS_AUTO_ACTIVATED_2027_KEY)).toBe("1");
  });

  it("respeita se o usuário desativar manualmente após a ativação automática de 2027", () => {
    const jan2027 = new Date(2027, 0, 2, 10, 0, 0);
    localStorage.setItem(IBS_CBS_AUTO_ACTIVATED_2027_KEY, "1");
    localStorage.setItem(SHOW_IBS_CBS_KEY, "0");

    const result = resolveInitialShowIbsCbs(localStorage, jan2027);

    expect(result).toEqual({ enabled: false, mutatedStorage: false });
    expect(localStorage.getItem(SHOW_IBS_CBS_KEY)).toBe("0");
  });
});
