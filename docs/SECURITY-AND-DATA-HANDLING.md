# Security and Data Handling

## 1. Current data boundary

RoundQuanta is currently a browser-only estimation utility. The application does not require user accounts, an application API, or a database. Workload values are held in the active page's React state while the user edits the form. The current implementation does not persist workload values to local storage or a server-side profile.

This is a description of the current application behavior, not a guarantee about the hosting provider, browser extensions, endpoint security, or third-party infrastructure.

## 2. Share URLs are readable data

A share link stores the workload form values and selected scale factor in a versioned JSON payload carried in the `rq` URL query parameter.

The payload is not encrypted, signed, or access-controlled. URL encoding is a transport representation, not confidentiality. Anyone with the link can inspect the payload and load the same assumptions. The share control states this directly beside the generated URL and advises users not to include confidential, personal, or customer data.

Share URLs may be copied into clipboard history, browser history, chat or email systems, screenshots, and infrastructure logs that record request URLs. Do not place credentials, access tokens, personal data, customer identifiers, confidential business metrics, or other sensitive information in workload fields.

## 3. Input validation and trust boundaries

Manual form values and URL payloads are treated as untrusted input.

The implementation applies multiple checks:

- Form text is parsed explicitly; empty fields are not silently converted to zero.
- The domain validator checks data types, finite numeric values, non-negative ranges, safe-integer DAU, the minimum peak multiplier, and cache-hit-rate bounds.
- Share payloads are limited in size and must contain exactly the supported envelope and form fields.
- Only the current payload version, supported size units, boolean-form strings, and supported scale factors are accepted.
- Restored values pass through the same form evaluation and domain validation path as manually entered values.
- Malformed, oversized, duplicate, unsupported, or invalid payloads are rejected and the application falls back to the example workload with a notice.

These checks protect application correctness and resource boundaries. They do not make a share URL private or establish the identity of its creator.

## 4. URL construction behavior

When a share URL is generated, the application removes existing query parameters and the URL fragment before adding the `rq` payload. It also rejects non-HTTP(S) schemes and URLs containing username or password credentials.

This prevents unrelated URL state from being copied into the share link. It does not remove data already present in the page URL from browser or hosting logs, nor does it prevent a user from sharing the resulting URL with an unintended recipient.

## 5. Browser permissions and external services

The share control uses the browser Clipboard API when available. If clipboard access is unavailable or denied, the generated URL remains selectable for manual copying. The estimate-summary action follows the same model: its plain-text content is assembled locally from the current validated workload and calculated results, copied only after an explicit user action, and exposed in a selectable text area if clipboard access is denied. The summary can include the versioned share URL, so it carries the same workload-assumption disclosure as the URL itself. RoundQuanta does not transmit the summary to a third-party service.

The application includes an outbound link to SystemRound learning content and a static public social-preview image. The preview image contains only generic product branding and illustrative example metrics; it does not include a user workload. Social metadata does not transmit workload inputs. RoundQuanta is independent and does not represent that external service as part of its own runtime or data store.

The current product scope does not require runtime application secrets. Deployment credentials belong in the hosting provider's configuration and must not be committed to the repository.

## 6. Operational recommendations

- Keep dependencies pinned through the committed npm lockfile and review dependency updates before merging.
- Keep GitHub Actions permissions to the minimum required for the checks being run.
- Do not commit `.env` files, access tokens, service credentials, or private workload examples.
- Review changes to the share payload contract as data-format changes; retain explicit version handling.
- If server-side persistence, accounts, analytics, or AI-assisted processing are introduced, document what data is collected, why it is needed, how long it is retained, who can access it, and how users can delete it before shipping that capability.

## 7. Reporting a concern

For a security issue in the application code, contact the repository maintainer privately before publishing exploit details. Do not include real credentials, private user data, or confidential workload information in a public issue.
