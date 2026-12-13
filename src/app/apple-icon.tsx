import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F4ECD8",
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="180"
          height="180"
          viewBox="0 0 64 64"
          fill="none"
        >
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="10"
            fill="#F4ECD8"
            stroke="#241914"
            strokeWidth="3"
          />
          <rect
            x="7"
            y="7"
            width="50"
            height="50"
            rx="6"
            fill="#FAF5E8"
            stroke="#8B1E1E"
            strokeWidth="1.5"
          />
          <circle cx="32" cy="32" r="15" stroke="#241914" strokeWidth="2.5" />
          <line
            x1="32"
            y1="11"
            x2="32"
            y2="21"
            stroke="#8B1E1E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="43"
            x2="32"
            y2="53"
            stroke="#8B1E1E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="11"
            y1="32"
            x2="21"
            y2="32"
            stroke="#8B1E1E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="43"
            y1="32"
            x2="53"
            y2="32"
            stroke="#8B1E1E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M32 23.5L34.35 28.75L40 29.4L35.75 33.25L36.9 38.85L32 36L27.1 38.85L28.25 33.25L24 29.4L29.65 28.75L32 23.5Z"
            fill="#8B1E1E"
            stroke="#241914"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
