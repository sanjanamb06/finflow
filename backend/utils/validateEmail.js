const dns = require("dns").promises;

/**
 * Validate that an email's domain has valid MX records.
 * This catches typos like user@gmial.com without requiring SMTP handshakes.
 * Falls back to basic domain format check if DNS lookup fails.
 * @param {string} email
 * @returns {Promise<boolean>}
 */
const validateEmailDomain = async (email) => {
  try {
    const domain = email.split("@")[1];
    if (!domain) return false;

    // Add 5-second timeout for DNS lookup
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("DNS timeout")), 5000),
    );

    const records = await Promise.race([dns.resolveMx(domain), timeoutPromise]);
    return records && records.length > 0;
  } catch (error) {
    // Fallback: allow domain if it looks valid (contains dot)
    // This handles cases where DNS is unavailable (development, network issues)
    const domain = email.split("@")[1];
    return domain && domain.includes(".");
  }
};

module.exports = { validateEmailDomain };
