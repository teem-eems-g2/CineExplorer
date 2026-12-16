import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#12151C',
        borderRadius: 40,
        border: '6px solid rgba(230, 200, 150, 0.35)',
      }}
    >
      <svg
        width="118"
        height="118"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="16" cy="16" r="10.2" stroke="#E6C896" strokeWidth="2.3" />
        <circle cx="16" cy="16" r="3.4" fill="#E05252" />
        <path
          d="M16 4V8.8M16 23.2V28M4 16H8.8M23.2 16H28"
          stroke="#E6C896"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    </div>,
    {
      ...size,
    }
  );
}
