import { ImageResponse } from 'next/og';

import {
  certificateSeoText,
  fetchPublicCertificate,
  sealLines,
} from '@/lib/seo-certificate';

const SIZE = { width: 1200, height: 630 };

// next/og lays out with flexbox only: every element with more than one child
// sets `display: flex`, and the seal label is HTML over the SVG because SVG
// text does not render there.
const Seal = ({ label }: { label: string }) => (
  <div
    style={{ display: 'flex', position: 'relative', width: 170, height: 230 }}
  >
    <svg width="170" height="230" viewBox="0 0 200 270">
      <polygon points="62,150 100,170 84,268 70,248 48,262" fill="#1E3A8A" />
      <polygon
        points="138,150 100,170 116,268 130,248 152,262"
        fill="#2563EB"
      />
      <circle cx="100" cy="100" r="92" fill="#1E3A5F" />
      <circle cx="100" cy="100" r="72" fill="#FFFFFF" />
      <circle
        cx="100"
        cy="100"
        r="64"
        fill="none"
        stroke="#94A3B8"
        strokeWidth="1.5"
      />
    </svg>
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: 170,
        height: 170,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: 1,
        lineHeight: 1.4,
        color: '#1E3A5F',
      }}
    >
      {sealLines(label).map((line) => (
        <div key={line} style={{ display: 'flex' }}>
          {line}
        </div>
      ))}
    </div>
  </div>
);

const clamp = (lines: number) =>
  ({ display: 'block', lineClamp: lines, overflow: 'hidden' }) as const;

/** The 1200x630 card social networks show when a certificate link is shared. */
export async function renderCertificateSocialImage(entityId: string) {
  const certificate = await fetchPublicCertificate(entityId);
  const text = certificate ? certificateSeoText(certificate) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          padding: 40,
          background: '#E5E7EB',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'flex',
            background: '#FFFFFF',
            border: '1px solid #D1D5DB',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.12)',
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: '48px 40px 40px 56px',
            }}
          >
            <div style={{ display: 'flex', fontSize: 22, color: '#4B5563' }}>
              {text ? (text.issuedOn ?? 'Verified certificate') : 'Certificate'}
            </div>
            {text ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  marginTop: 48,
                }}
              >
                <div
                  style={{
                    ...clamp(2),
                    fontSize: 58,
                    fontWeight: 700,
                    color: '#111827',
                  }}
                >
                  {text.recipient ?? text.certificateTitle}
                </div>
                {text.itemName && (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div
                      style={{
                        display: 'flex',
                        fontSize: 26,
                        color: '#4B5563',
                        marginTop: 22,
                      }}
                    >
                      has successfully completed
                    </div>
                    <div
                      style={{
                        ...clamp(2),
                        fontSize: 40,
                        fontWeight: 700,
                        color: '#111827',
                        marginTop: 8,
                      }}
                    >
                      {text.itemName}
                    </div>
                  </div>
                )}
                <div
                  style={{
                    ...clamp(1),
                    fontSize: 22,
                    color: '#6B7280',
                    marginTop: 18,
                  }}
                >
                  {text.certificateTitle}
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  marginTop: 48,
                  fontSize: 52,
                  fontWeight: 700,
                  color: '#111827',
                }}
              >
                This certificate is no longer available
              </div>
            )}
            {text && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  marginTop: 'auto',
                  fontSize: 22,
                  color: '#1D4ED8',
                  fontWeight: 600,
                }}
              >
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  style={{ marginRight: 10 }}
                >
                  <circle cx="12" cy="12" r="11" fill="#2563EB" />
                  <path
                    d="M7 12.5l3.2 3.2L17 9"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Verified certificate
              </div>
            )}
          </div>
          <div
            style={{
              width: 260,
              display: 'flex',
              justifyContent: 'center',
              paddingTop: 44,
              background: 'linear-gradient(135deg, #EEF2F7 0%, #E2E8F0 100%)',
            }}
          >
            <Seal
              label={text?.itemName ? 'Course certificate' : 'Certificate'}
            />
          </div>
        </div>
      </div>
    ),
    SIZE,
  );
}
