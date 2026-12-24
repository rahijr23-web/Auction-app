import { forwardRef } from 'react';
import html2canvas from 'html2canvas';

export interface PlayerProfileCardProps {
  leagueName: string;
  leagueLogo?: string;
  cardHeaderTitle?: string;
  stampText?: string;
  playerPhoto?: string;
  playerName: string;
  roleLabel: string;
  playerIdLabel: string;
  basePriceLabel: string;
  /** Optional scale for responsive preview without changing the 480x600 export canvas */
  className?: string;
}

function splitStampLines(raw: string): [string, string] | [string] {
  const clean = (raw || 'PLAYER CONFIRMED').trim().toUpperCase();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return [clean || 'CONFIRMED'];
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
}

function initialsFromName(name: string): string {
  const words = (name || 'PL').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] || 'PL').slice(0, 2).toUpperCase();
}

export const PlayerProfileCard = forwardRef<HTMLDivElement, PlayerProfileCardProps>(
  function PlayerProfileCard(
    {
      leagueName,
      leagueLogo,
      cardHeaderTitle,
      stampText,
      playerPhoto,
      playerName,
      roleLabel,
      playerIdLabel,
      basePriceLabel,
      className,
    },
    ref,
  ) {
    const cleanLeague = (leagueName || 'ZBSM ELITE CUP 2026').trim().toUpperCase();
    const cleanHeader = (cardHeaderTitle || 'PLAYER PROFILE').trim().toUpperCase();
    const cleanName = (playerName || 'PLAYER NAME').trim().toUpperCase();
    const cleanRole = (roleLabel || 'ALLROUNDER').trim().toUpperCase();
    const cleanId = (playerIdLabel || '#ZBSM01').trim().toUpperCase();
    const cleanPrice = (basePriceLabel || '৳0').trim().toUpperCase();
    const stampLines = splitStampLines(stampText || 'PLAYER CONFIRMED');

    const leagueFontSize = cleanLeague.length > 26 ? 32 : cleanLeague.length > 20 ? 38 : 44;
    const headerFontSize = cleanHeader.length > 18 ? 40 : 50;
    const nameFontSize = cleanName.length > 20 ? 22 : cleanName.length > 15 ? 25 : 28;
    const valueFontSize =
      Math.max(cleanRole.length, cleanId.length, cleanPrice.length) > 13 ? 17 : 20;

    return (
      <div
        ref={ref}
        className={className}
        style={{
          width: '480px',
          height: '600px',
          position: 'relative',
          overflow: 'hidden',
          background:
            'radial-gradient(circle at 50% 25%, #1d3b75 0%, #0d1f42 45%, #071226 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '22px 24px 24px',
          fontFamily: "'Barlow Condensed', 'Outfit', 'Plus Jakarta Sans', sans-serif",
          boxSizing: 'border-box',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          flexShrink: 0,
        }}
      >
        {/* Subtle brush/grunge diagonal texture overlay */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'repeating-linear-gradient(-20deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 3px, transparent 3px, transparent 14px)',
            pointerEvents: 'none',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 12% 85%, rgba(82,164,250,0.14) 0%, transparent 40%), radial-gradient(circle at 88% 12%, rgba(82,164,250,0.12) 0%, transparent 38%)',
            pointerEvents: 'none',
          }}
        />

        {/* Top Center League Logo */}
        <div
          style={{
            height: '76px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '8px',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {leagueLogo ? (
            <img
              src={leagueLogo}
              alt="League Logo"
              crossOrigin="anonymous"
              style={{
                maxHeight: '74px',
                maxWidth: '150px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          ) : (
            <div
              style={{
                padding: '6px 14px',
                border: '2px solid #58a6f8',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: 700,
                letterSpacing: '1.2px',
                color: '#ffffff',
                backgroundColor: 'rgba(13, 31, 66, 0.45)',
              }}
            >
              LEAGUE LOGO
            </div>
          )}
        </div>

        {/* Title Block */}
        <div
          style={{
            fontSize: `${headerFontSize}px`,
            fontWeight: 800,
            lineHeight: 0.96,
            letterSpacing: '1.5px',
            color: '#ffffff',
            textTransform: 'uppercase',
            textAlign: 'center',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {cleanHeader}
        </div>
        <div
          style={{
            fontSize: `${leagueFontSize}px`,
            fontWeight: 800,
            lineHeight: 1.02,
            letterSpacing: '1px',
            color: '#56a8fc',
            textTransform: 'uppercase',
            textAlign: 'center',
            marginBottom: '20px',
            maxWidth: '436px',
            overflowWrap: 'anywhere',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {cleanLeague}
        </div>

        {/* Center Polaroid Photo Frame with -3.5deg Sky-Blue Accent Layer */}
        <div
          style={{
            position: 'relative',
            width: '266px',
            zIndex: 2,
            marginBottom: '18px',
          }}
        >
          {/* Tilted sky-blue accent frame */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-6px',
              bottom: '4px',
              left: '-6px',
              backgroundColor: '#52a4fa',
              borderRadius: '14px',
              transform: 'rotate(-3.5deg)',
              zIndex: 1,
            }}
          />

          {/* Front off-white rounded Polaroid card */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              backgroundColor: '#eef0f2',
              borderRadius: '14px',
              padding: '14px 14px 12px',
              boxShadow: '0 12px 26px rgba(0, 0, 0, 0.35)',
              boxSizing: 'border-box',
            }}
          >
            {/* Outer relative wrapper so circular seal badge overlaps cleanly without clipping */}
            <div style={{ position: 'relative', width: '100%', height: '238px' }}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  backgroundColor: '#1a243b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {playerPhoto ? (
                  <img
                    src={playerPhoto}
                    alt={cleanName}
                    crossOrigin="anonymous"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                      display: 'block',
                    }}
                  />
                ) : (
                  <span
                    style={{
                      fontSize: '72px',
                      fontWeight: 800,
                      color: '#56a8fc',
                      letterSpacing: '2px',
                    }}
                  >
                    {initialsFromName(cleanName)}
                  </span>
                )}
              </div>

              {/* Translucent circular seal stamp badge */}
              <div
                style={{
                  position: 'absolute',
                  right: '-14px',
                  bottom: '-10px',
                  width: '82px',
                  height: '82px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(15, 31, 66, 0.62)',
                  border: '2px solid rgba(255, 255, 255, 0.5)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  color: 'rgba(255, 255, 255, 0.92)',
                  fontSize: '11px',
                  fontWeight: 700,
                  lineHeight: 1.05,
                  transform: 'rotate(-16deg)',
                  letterSpacing: '0.6px',
                  pointerEvents: 'none',
                  padding: '4px',
                  boxSizing: 'border-box',
                }}
              >
                {stampLines.map((line, idx) => (
                  <span key={idx}>{line}</span>
                ))}
              </div>
            </div>

            <div
              style={{
                textAlign: 'center',
                fontSize: `${nameFontSize}px`,
                fontWeight: 800,
                color: '#0e1b33',
                textTransform: 'uppercase',
                letterSpacing: '0.6px',
                marginTop: '10px',
                lineHeight: 1.05,
                overflowWrap: 'anywhere',
              }}
            >
              {cleanName}
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Info Row */}
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '8px',
            marginTop: 'auto',
            padding: '0 4px',
            boxSizing: 'border-box',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#56a8fc',
                textTransform: 'uppercase',
                borderBottom: '1.5px solid #56a8fc',
                paddingBottom: '1px',
                marginBottom: '3px',
                letterSpacing: '0.6px',
                whiteSpace: 'nowrap',
              }}
            >
              ROLE
            </span>
            <span
              style={{
                fontSize: `${valueFontSize}px`,
                fontWeight: 700,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                whiteSpace: 'nowrap',
              }}
            >
              {cleanRole}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#56a8fc',
                textTransform: 'uppercase',
                borderBottom: '1.5px solid #56a8fc',
                paddingBottom: '1px',
                marginBottom: '3px',
                letterSpacing: '0.6px',
                whiteSpace: 'nowrap',
              }}
            >
              PLAYER ID
            </span>
            <span
              style={{
                fontSize: `${valueFontSize}px`,
                fontWeight: 700,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                whiteSpace: 'nowrap',
              }}
            >
              {cleanId}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 0 }}>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#56a8fc',
                textTransform: 'uppercase',
                borderBottom: '1.5px solid #56a8fc',
                paddingBottom: '1px',
                marginBottom: '3px',
                letterSpacing: '0.6px',
                whiteSpace: 'nowrap',
              }}
            >
              BASE PRICE
            </span>
            <span
              style={{
                fontSize: `${valueFontSize}px`,
                fontWeight: 700,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                whiteSpace: 'nowrap',
              }}
            >
              {cleanPrice}
            </span>
          </div>
        </div>
      </div>
    );
  },
);

export async function downloadPlayerProfileCardPng(
  cardEl: HTMLElement,
  playerName: string,
): Promise<string> {
  // Ensure fonts and all visible images finish loading before html2canvas capture
  try {
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      await document.fonts.ready;
    }
  } catch {
    // Continue gracefully if fonts API is unavailable
  }

  const imgs = Array.from(cardEl.querySelectorAll('img')).filter((img) => Boolean(img.src));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        window.setTimeout(done, 4000);
      });
    }),
  );

  // Clone offscreen at unscaled 480x600 so mobile preview scaling never shrinks the exported PNG
  const clone = cardEl.cloneNode(true) as HTMLElement;
  clone.style.transform = 'none';
  clone.style.position = 'fixed';
  clone.style.left = '-9999px';
  clone.style.top = '0';
  clone.style.zIndex = '-1';
  document.body.appendChild(clone);

  try {
    const canvas = await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
      logging: false,
      width: 480,
      height: 600,
    });
    const safeName =
      (playerName || 'Player')
        .trim()
        .replace(/[^a-zA-Z0-9\s_-]/g, '')
        .replace(/\s+/g, '_') || 'Player';
    const filename = `${safeName}_profile_card.png`;
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    return filename;
  } finally {
    clone.remove();
  }
}
