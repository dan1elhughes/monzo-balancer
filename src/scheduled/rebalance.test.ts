import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleScheduledRebalance } from "./rebalance";
import { getClient } from "../services/monzo";
import { balanceAccount } from "../balancer";
import { Env } from "../types";

vi.mock("../services/monzo", () => ({ getClient: vi.fn() }));
vi.mock("../balancer", () => ({ balanceAccount: vi.fn() }));
vi.mock("../services/monzo-http-diagnostics", () => ({
	getMonzoHttpDiagnostics: vi.fn(),
}));

describe("scheduled rebalance", () => {
	const all = vi.fn();
	const env = {
		DB: { prepare: vi.fn(() => ({ all })) },
	} as unknown as Env;
	const client = {} as any;
	const config = { monzo_account_id: "acc_one" } as any;

	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(getClient).mockResolvedValue({ client, config });
	});

	it("balances each account from its current balance", async () => {
		all.mockResolvedValue({
			results: [{ monzo_account_id: "acc_one" }],
		});
		await handleScheduledRebalance(env);
		expect(getClient).toHaveBeenCalledWith(env, "acc_one");
		expect(balanceAccount).toHaveBeenCalledWith(client, config);
	});

	it("continues with other accounts when one fails", async () => {
		all.mockResolvedValue({
			results: [
				{ monzo_account_id: "acc_one" },
				{ monzo_account_id: "acc_two" },
			],
		});
		vi.mocked(getClient).mockRejectedValueOnce(new Error("auth failed"));
		await handleScheduledRebalance(env);
		expect(getClient).toHaveBeenCalledWith(env, "acc_two");
		expect(balanceAccount).toHaveBeenCalledTimes(1);
	});
});
