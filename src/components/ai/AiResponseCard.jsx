import { useState } from 'react';
import {
  Sparkles, BookOpen, ListChecks, Stethoscope, Copy, Check, Lock,
} from 'lucide-react';
import { parseAiSections, parseInlineTokens } from '../../lib/aiFormat';
import { Badge } from '../ui/shadcn/Badge';
import { useLanguage } from '../../contexts/LanguageContext';

const SECTION_THEMES = [
  { icon: BookOpen, bg: 'var(--accent-subtle)', color: 'var(--accent)' },
  { icon: ListChecks, bg: 'var(--color-blue-bg)', color: 'var(--color-blue)' },
  { icon: Stethoscope, bg: 'var(--color-purple-bg)', color: 'var(--color-purple)' },
];

function FormattedInline({ text }) {
  const tokens = parseInlineTokens(text);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'bold') {
          return (
            <strong key={idx} style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {tok.value}
            </strong>
          );
        }
        if (tok.type === 'code') {
          return (
            <code
              key={idx}
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: '0.82em',
                padding: '2px 6px',
                borderRadius: 6,
                backgroundColor: 'var(--bg-surface-muted)',
                color: 'var(--accent-text)',
              }}
            >
              {tok.value}
            </code>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </>
  );
}

export function AiResponseCard({
  title,
  badgeText,
  content,
  source = 'gemini',
  model,
  disclaimer,
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!content) return null;

  const sections = parseAiSections(content);
  const isGemini = source === 'gemini';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  return (
    <div
      className="card"
      style={{
        marginTop: 22,
        padding: 'clamp(18px, 3vw, 26px)',
        borderRadius: 'var(--radius-xl)',
        border: '1.5px solid rgba(5, 150, 105, 0.35)',
        background: 'linear-gradient(180deg, rgba(5, 150, 105, 0.06) 0%, var(--bg-surface) 38%)',
        boxShadow: 'var(--shadow-md)',
        animation: 'fadeIn 0.22s ease both',
      }}
    >
      {/* Top Meta Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          paddingBottom: 14,
          marginBottom: 16,
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexWrap: 'wrap' }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--radius-md)',
              background: isGemini ? 'var(--accent)' : 'var(--color-blue)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <Sparkles size={17} />
          </div>
          <div>
            <h4
              style={{
                fontFamily: "'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif",
                fontSize: '1.125rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                margin: 0,
                letterSpacing: '-0.015em',
              }}
            >
              {title}
            </h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <Badge variant={isGemini ? 'emerald' : 'sky'}>
                {isGemini ? (model || 'Gemini AI') : t('ai.localGlossaryTag')}
              </Badge>
              {badgeText && <Badge variant="outline">{badgeText}</Badge>}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleCopy}
          style={{ flexShrink: 0 }}
        >
          {copied ? <Check size={14} color="var(--color-success)" /> : <Copy size={14} />}
          {copied ? t('ai.copiedBtn') : t('ai.copyBtn')}
        </button>
      </div>

      {/* Structured Section Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {sections.map((section, secIdx) => {
          const theme = SECTION_THEMES[secIdx % SECTION_THEMES.length];
          const SectionIcon = theme.icon;

          return (
            <div
              key={`${section.heading || 'sec'}-${secIdx}`}
              style={{
                padding: '15px 18px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--md-surface-container-low)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {section.heading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: theme.bg,
                      color: theme.color,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <SectionIcon size={15} />
                  </span>
                  <h5
                    style={{
                      fontFamily: "'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif",
                      fontSize: '0.9375rem',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      margin: 0,
                    }}
                  >
                    {section.heading}
                  </h5>
                </div>
              )}

              <div
                style={{
                  fontFamily: "'DM Sans', 'Noto Sans Bengali', sans-serif",
                  fontSize: '0.9125rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.72,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {section.blocks.map((block, bIdx) => {
                  if (block.type === 'paragraph') {
                    return (
                      <p key={bIdx} style={{ margin: 0 }}>
                        <FormattedInline text={block.text} />
                      </p>
                    );
                  }
                  if (block.type === 'bullets') {
                    return (
                      <ul
                        key={bIdx}
                        style={{
                          margin: 0,
                          paddingLeft: 18,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 7,
                        }}
                      >
                        {block.items.map((item, iIdx) => (
                          <li key={iIdx} style={{ paddingLeft: 2 }}>
                            <FormattedInline text={item} />
                          </li>
                        ))}
                      </ul>
                    );
                  }
                  return (
                    <ol
                      key={bIdx}
                      style={{
                        margin: 0,
                        paddingLeft: 20,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7,
                      }}
                    >
                      {block.items.map((item, iIdx) => (
                        <li key={iIdx} style={{ paddingLeft: 2 }}>
                          <FormattedInline text={item} />
                        </li>
                      ))}
                    </ol>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Safety Disclaimer Footer */}
      {disclaimer && (
        <div
          style={{
            marginTop: 14,
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            lineHeight: 1.45,
          }}
        >
          <Lock size={13} style={{ flexShrink: 0, color: 'var(--accent)' }} />
          <span>{disclaimer}</span>
        </div>
      )}
    </div>
  );
}
