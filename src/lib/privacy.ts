/**
 * Privacy notice metadata shared between the public policy page, the consent
 * components and the server actions that record consent evidence.
 *
 * Client-safe: no server-only imports, no environment access.
 */

/**
 * Version identifier of the published privacy notice. Stored alongside the
 * consent timestamp wherever consent is recorded, so the wording a data
 * subject agreed to can be reconstructed later (DPA 2019 s.32(1) places the
 * burden of proving consent on the controller).
 */
export const POLICY_VERSION = '2026-12-28';

/** Human-readable date shown on the privacy notice. */
export const POLICY_LAST_UPDATED = '28 December 2026';

/** Route of the privacy notice. */
export const PRIVACY_PATH = '/privacy';

/** Version string announced to data subjects in the notice. */
export const POLICY_VERSION_LABEL = `v${POLICY_VERSION}`;

/** Consent checkbox label shared by every collecting form. */
export const CONSENT_TEXT =
  'I agree to the processing of my data as described in the';

/** Sentence shown under forms that collect data without a checkbox. */
export const COLLECTION_NOTICE =
  'We use the details you provide only to respond to your enquiry. See our';
