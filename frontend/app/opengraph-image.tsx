import { ImageResponse } from 'next/og';

export const alt = 'AllForAll — Connect people who can help with people who need it';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: 'linear-gradient(135deg, #F97316 0%, #0D9488 100%)',
          padding: 80,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            marginBottom: 36,
          }}
        >
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 9999,
              border: '4px solid rgba(255,255,255,0.85)',
              display: 'flex',
            }}
          />
          <div style={{ display: 'flex', fontSize: 72, fontWeight: 800, color: 'white' }}>
            AllForAll
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 38,
            fontWeight: 600,
            color: 'rgba(255,255,255,0.95)',
            textAlign: 'center',
            maxWidth: 900,
            lineHeight: 1.3,
          }}
        >
          Connect people who can help with people who need it.
        </div>
      </div>
    ),
    { ...size }
  );
}
