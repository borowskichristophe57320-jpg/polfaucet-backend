/**
 * Notik Push Notification Helper
 * Sends push notifications to users via the Notik platform
 */
const NOTIK_API_KEY = process.env.NOTIK_API_KEY;
const NOTIK_API_URL = "https://api.notik.me/v1";
/**
 * Send a push notification via Notik
 */
export async function sendNotikNotification(notification) {
    if (!NOTIK_API_KEY) {
        console.warn("[Notik] No API key configured, skipping notification");
        return false;
    }
    try {
        const payload = {
            title: notification.title,
            message: notification.message,
            icon: notification.icon || "https://polfaucet.fr/favicon.ico",
            url: notification.url || "https://polfaucet.fr/dashboard",
        };
        if (notification.userId) {
            payload.user_id = notification.userId;
        }
        if (notification.data) {
            payload.data = notification.data;
        }
        const response = await fetch(`${NOTIK_API_URL}/notifications`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${NOTIK_API_KEY}`,
                "X-API-Key": NOTIK_API_KEY,
            },
            body: JSON.stringify(payload),
        });
        if (!response.ok) {
            const errorText = await response.text();
            console.error("[Notik] Failed to send notification:", response.status, errorText);
            return false;
        }
        console.log("[Notik] Notification sent successfully:", notification.title);
        return true;
    }
    catch (error) {
        console.error("[Notik] Error sending notification:", error);
        return false;
    }
}
/**
 * Broadcast notification to all subscribers
 */
export async function broadcastNotikNotification(notification) {
    if (!NOTIK_API_KEY) {
        console.warn("[Notik] No API key configured, skipping broadcast");
        return false;
    }
    try {
        const response = await fetch(`${NOTIK_API_URL}/notifications/broadcast`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${NOTIK_API_KEY}`,
                "X-API-Key": NOTIK_API_KEY,
            },
            body: JSON.stringify({
                title: notification.title,
                message: notification.message,
                icon: notification.icon || "https://polfaucet.fr/favicon.ico",
                url: notification.url || "https://polfaucet.fr",
                data: notification.data,
            }),
        });
        if (!response.ok) {
            const errorText = await response.text();
            console.error("[Notik] Failed to broadcast:", response.status, errorText);
            return false;
        }
        console.log("[Notik] Broadcast sent successfully:", notification.title);
        return true;
    }
    catch (error) {
        console.error("[Notik] Error broadcasting:", error);
        return false;
    }
}
/**
 * Validate the Notik API key
 */
export async function validateNotikKey() {
    if (!NOTIK_API_KEY) {
        return { valid: false };
    }
    try {
        const response = await fetch(`${NOTIK_API_URL}/app`, {
            headers: {
                "Authorization": `Bearer ${NOTIK_API_KEY}`,
                "X-API-Key": NOTIK_API_KEY,
            },
        });
        if (response.ok) {
            const info = await response.json();
            return { valid: true, info };
        }
        // Try alternative endpoint
        const response2 = await fetch(`${NOTIK_API_URL}/ping`, {
            headers: {
                "Authorization": `Bearer ${NOTIK_API_KEY}`,
                "X-API-Key": NOTIK_API_KEY,
            },
        });
        return { valid: response2.ok };
    }
    catch {
        return { valid: false };
    }
}
// ─── Pre-built notification templates ─────────────────────────────────────────
export const NotikTemplates = {
    claimSuccess: (amount) => ({
        title: "🎉 Claim réussi !",
        message: `Vous avez gagné ${amount.toFixed(4)} POL. Prochain claim dans 4 heures.`,
        url: "https://polfaucet.fr/dashboard",
    }),
    lotteryWin: (amount) => ({
        title: "🏆 Vous avez gagné la loterie !",
        message: `Félicitations ! Vous remportez ${amount.toFixed(4)} POL dans le tirage d'aujourd'hui !`,
        url: "https://polfaucet.fr/lottery",
    }),
    withdrawalApproved: (amount) => ({
        title: "✅ Retrait approuvé",
        message: `Votre retrait de ${amount.toFixed(4)} POL a été approuvé et sera traité sous peu.`,
        url: "https://polfaucet.fr/withdrawal",
    }),
    withdrawalRejected: (reason) => ({
        title: "❌ Retrait refusé",
        message: reason || "Votre demande de retrait a été refusée. Contactez le support.",
        url: "https://polfaucet.fr/withdrawal",
    }),
    referralJoined: (referralName) => ({
        title: "👥 Nouveau filleul !",
        message: `${referralName} a rejoint PolFaucet via votre lien. Vous gagnez 10% de ses récompenses !`,
        url: "https://polfaucet.fr/referral",
    }),
    miningReward: (amount) => ({
        title: "⛏️ Récompense de mining",
        message: `Votre minage passif a généré ${amount.toFixed(6)} POL.`,
        url: "https://polfaucet.fr/mining",
    }),
    premiumActivated: () => ({
        title: "👑 Premium activé !",
        message: "Votre abonnement Premium est actif. Profitez de x2 récompenses pendant 30 jours !",
        url: "https://polfaucet.fr/premium",
    }),
    dailyReminder: () => ({
        title: "⚡ Votre faucet vous attend !",
        message: "N'oubliez pas de collecter vos POL quotidiens sur PolFaucet.",
        url: "https://polfaucet.fr/dashboard",
    }),
    lotteryDraw: (winner, amount) => ({
        title: "🎰 Tirage de la loterie !",
        message: `Le gagnant du jour est ${winner} avec ${amount.toFixed(4)} POL ! Participez demain.`,
        url: "https://polfaucet.fr/lottery",
    }),
};
//# sourceMappingURL=notik.js.map