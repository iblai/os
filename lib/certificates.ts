/** A certificate's shareable page on this app; `/credentials/<id>` is an alias of it. */
export const publicCertificatePath = (assertionEntityId: string) =>
  `/certificates/${encodeURIComponent(assertionEntityId)}`;

/** The absolute address of that page, for sharing from the profile. */
export const publicCertificateUrl = (assertionEntityId: string) =>
  `${window.location.origin}${publicCertificatePath(assertionEntityId)}`;

/** The same certificate inside the app, for people signed in here. */
export const inAppCertificatePath = (
  tenantKey: string,
  assertionEntityId: string,
) =>
  `/platform/${tenantKey}/credentials/${encodeURIComponent(assertionEntityId)}`;
