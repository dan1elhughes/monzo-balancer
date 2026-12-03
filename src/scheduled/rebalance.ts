import { castId } from "@otters/monzo";
import { Env } from "../types";
import { logger } from "../logger";
import { getClient } from "../services/monzo";
import { balanceAccount } from "../balancer";
import { getMonzoHttpDiagnostics } from "../services/monzo-http-diagnostics";

export async function handleScheduledRebalance(env: Env): Promise<void> {
	const accounts = await env.DB.prepare(
		"SELECT monzo_account_id FROM monzo_accounts",
	).all<{ monzo_account_id: string }>();

	for (const { monzo_account_id } of accounts.results) {
		try {
			const { client, config } = await getClient(
				env,
				castId(monzo_account_id, "acc"),
			);
			const result = await balanceAccount(client, config);
			logger.info("Scheduled rebalance completed", {
				accountId: monzo_account_id,
				result: result ?? "no transfer",
			});
		} catch (e) {
			const diagnostics = await getMonzoHttpDiagnostics(e);
			logger.error("Scheduled rebalance failed", {
				accountId: monzo_account_id,
				...diagnostics,
			});
		}
	}
}
